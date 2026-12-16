"""Gemini extraction with structured output, one repair retry and typed errors."""

import re

from google import genai
from google.genai import types

from app.config import Settings, get_settings
from app.core.exceptions import AppError
from app.schemas.llm_profile import LLMProfile
from app.schemas.profile import Profile
from app.services.normalizer import is_meaningful, normalize
from app.services.prompt import SYSTEM_PROMPT, build_repair_prompt, build_user_prompt

MAX_RESUME_CHARS = 30_000
MAX_OUTPUT_TOKENS = 8192


def extract_profile(resume_text: str, settings: Settings | None = None) -> Profile:
    """Turn resume text into a clean Profile, or raise AppError.

    The raw Gemini output is validated against the Pydantic schema. A single
    repair attempt feeds the validation error back to the model. Provider
    failures and invalid output are mapped to distinct error codes so the UI
    can explain what happened.
    """
    settings = settings or get_settings()
    if not settings.gemini_api_key:
        raise AppError(
            "LLM_NOT_CONFIGURED",
            503,
            "AI extraction isn't configured on the server yet.",
            details="Add GEMINI_API_KEY to backend/.env and restart the API.",
        )

    client = genai.Client(api_key=settings.gemini_api_key)
    text = resume_text[:MAX_RESUME_CHARS]

    raw = _generate(client, settings, build_user_prompt(text))
    try:
        llm_profile = LLMProfile.model_validate_json(raw)
    except ValueError as first_error:
        raw = _generate(
            client,
            settings,
            build_repair_prompt(text, raw, str(first_error)),
        )
        try:
            llm_profile = LLMProfile.model_validate_json(raw)
        except ValueError:
            raise AppError(
                "LLM_INVALID_OUTPUT",
                502,
                "The AI returned an unexpected response. Please try again.",
            ) from None

    profile = normalize(llm_profile)
    if not is_meaningful(profile):
        raise AppError(
            "INSUFFICIENT_DATA",
            422,
            "We couldn't find profile details in this resume.",
            details="Make sure the PDF includes a name plus education, experience, skills or projects.",
        )
    return profile


def _generate(client: genai.Client, settings: Settings, prompt: str) -> str:
    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=LLMProfile,
                temperature=0.1,
                max_output_tokens=MAX_OUTPUT_TOKENS,
            ),
        )
    except Exception as exc:
        raise AppError(
            "LLM_UNAVAILABLE",
            502,
            "The AI service is unavailable right now. Please try again in a minute.",
            details=exc.__class__.__name__,
        ) from None

    try:
        text = (response.text or "").strip()
    except Exception:
        text = ""

    text = _strip_code_fence(text)
    if not text:
        raise AppError(
            "LLM_INVALID_OUTPUT",
            502,
            "The AI returned an empty response. Please try again.",
        )
    return text


def _strip_code_fence(text: str) -> str:
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
        text = re.sub(r"\s*```$", "", text)
    return text.strip()
