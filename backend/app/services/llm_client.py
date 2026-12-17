"""Gemini extraction with single-call resume validation, bounded retries, caching, and typed errors."""

from collections import OrderedDict
import hashlib
import re
from threading import Lock
import time

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
import httpx

from app.config import Settings, get_settings
from app.core.exceptions import AppError
from app.schemas.llm_profile import LLMProfile
from app.schemas.profile import Profile
from app.services.normalizer import is_meaningful, normalize
from app.services.prompt import SYSTEM_PROMPT, build_repair_prompt, build_user_prompt

MAX_RESUME_CHARS = 30_000
MAX_OUTPUT_TOKENS = 8192
_CACHE_MAX_ITEMS = 32
_CACHE_TTL_SECONDS = 600.0
_PROMPT_HASH = hashlib.sha256(SYSTEM_PROMPT.encode("utf-8")).hexdigest()[:12]

_cache_lock = Lock()
_extraction_cache: OrderedDict[tuple[str, str, str], tuple[float, Profile]] = OrderedDict()


def clear_extraction_cache() -> None:
    """Clear cached extraction responses (primarily for deterministic tests)."""
    with _cache_lock:
        _extraction_cache.clear()


def extract_profile(resume_text: str, settings: Settings | None = None) -> Profile:
    """Classify and turn resume text into a clean Profile, or raise AppError.

    Uses a bounded TTL SHA-256 cache to skip duplicate Gemini calls for identical
    resume text. Transient upstream errors are retried with bounded exponential
    backoff, and malformed JSON gets one schema-repair retry.
    """
    settings = settings or get_settings()
    if not settings.gemini_api_key:
        raise AppError(
            "LLM_NOT_CONFIGURED",
            503,
            "AI extraction isn't configured on the server yet.",
            details="Add GEMINI_API_KEY to backend/.env and restart the API.",
        )

    text = resume_text[:MAX_RESUME_CHARS]
    cache_key = (
        hashlib.sha256(text.encode("utf-8")).hexdigest(),
        settings.gemini_model,
        _PROMPT_HASH,
    )
    now = time.monotonic()
    with _cache_lock:
        expired_keys = [k for k, (expires_at, _) in _extraction_cache.items() if expires_at <= now]
        for expired_key in expired_keys:
            _extraction_cache.pop(expired_key, None)
        cached = _extraction_cache.get(cache_key)
        if cached is not None:
            _extraction_cache.move_to_end(cache_key)
            return cached[1].model_copy(deep=True)

    client = genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(
            timeout=max(1000, int(settings.llm_timeout_seconds * 1000))
        ),
    )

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

    if not llm_profile.is_resume:
        reason = llm_profile.rejection_reason.strip()
        raise AppError(
            "INVALID_RESUME",
            422,
            "This PDF does not appear to be a resume or CV.",
            details=reason
            or "Upload a student, fresher, or experienced resume. Invoices, research papers, bank statements, books, and standalone certificates are not accepted.",
        )

    profile = normalize(llm_profile)
    if not is_meaningful(profile):
        raise AppError(
            "INSUFFICIENT_DATA",
            422,
            "We couldn't find profile details in this resume.",
            details="Make sure the PDF includes a name plus education, experience, skills or projects.",
        )

    with _cache_lock:
        _extraction_cache[cache_key] = (
            time.monotonic() + _CACHE_TTL_SECONDS,
            profile.model_copy(deep=True),
        )
        while len(_extraction_cache) > _CACHE_MAX_ITEMS:
            _extraction_cache.popitem(last=False)

    return profile


def _is_retryable_error(exc: Exception) -> bool:
    if isinstance(exc, genai_errors.ServerError):
        return True
    if isinstance(exc, genai_errors.ClientError):
        return exc.code == 429
    return isinstance(exc, (httpx.TimeoutException, httpx.TransportError, TimeoutError, OSError))


def _map_provider_error(exc: Exception) -> AppError:
    if isinstance(exc, genai_errors.ClientError):
        if exc.code == 429:
            return AppError(
                "LLM_QUOTA_EXCEEDED",
                429,
                "The AI extraction quota is temporarily exhausted. Please wait a minute and try again.",
                details="You can still use Try Sample Resume while quota resets.",
            )
        msg = f"{exc.status or ''} {exc.message or ''}".lower()
        if exc.code in (401, 403) or (
            exc.code == 400 and any(tok in msg for tok in ("api key", "api_key", "permission", "unauthenticated"))
        ):
            return AppError(
                "LLM_NOT_CONFIGURED",
                503,
                "AI extraction credentials are invalid or unauthorized on the server.",
                details="Verify GEMINI_API_KEY configuration on the server.",
            )

    if isinstance(exc, (httpx.TimeoutException, TimeoutError)):
        return AppError(
            "LLM_TIMEOUT",
            504,
            "AI extraction timed out. Please try again.",
            details="The upstream model took too long to respond.",
        )

    return AppError(
        "LLM_UNAVAILABLE",
        502,
        "The AI service is unavailable right now. Please try again in a minute.",
        details=exc.__class__.__name__,
    )


def _generate(client: genai.Client, settings: Settings, prompt: str) -> str:
    max_attempts = 1 + max(0, settings.llm_max_retries)
    response = None

    for attempt in range(max_attempts):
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
            break
        except Exception as exc:
            should_retry = _is_retryable_error(exc) and (attempt + 1 < max_attempts)
            if not should_retry:
                raise _map_provider_error(exc) from None
            time.sleep(0.8 * (2**attempt))

    try:
        text = (response.text or "").strip() if response is not None else ""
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
