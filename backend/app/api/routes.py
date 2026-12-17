from functools import lru_cache
import json
from pathlib import Path
import unicodedata

from fastapi import APIRouter, Depends, File, Form, Request, UploadFile
from fastapi.responses import HTMLResponse, Response
from pydantic import BaseModel
from starlette.concurrency import run_in_threadpool

from app.config import get_settings
from app.core.exceptions import AppError
from app.schemas.profile import Profile
from app.services.llm_client import extract_profile
from app.services.normalizer import is_meaningful, sanitize_profile
from app.services.pdf_extract import extract_text
from app.services.rate_limit import enforce_extraction_rate_limit
from app.services.renderer import AccentId, TemplateId, render_portfolio
from app.services.store import store

router = APIRouter(prefix="/api")

SAMPLE_PROFILE_PATH = Path(__file__).resolve().parents[1] / "data" / "sample_profile.json"


class RenderRequest(BaseModel):
    profile: Profile
    template: TemplateId = "modern"
    accent: AccentId = "teal"


@lru_cache(maxsize=1)
def _load_sample_profile() -> Profile:
    raw = json.loads(SAMPLE_PROFILE_PATH.read_text(encoding="utf-8"))
    return Profile.model_validate(raw)


@router.get("/health")
def health() -> dict:
    settings = get_settings()
    return {"status": "ok", "llm_configured": bool(settings.gemini_api_key)}


@router.get("/sample")
def sample_resume() -> dict:
    """Return a pre-extracted sample profile for instant recruiter testing."""
    profile = _load_sample_profile()
    return {
        "filename": "alex-sharma-sample-resume.pdf",
        "profile": profile.model_dump(mode="json"),
    }


async def _ensure_single_file(request: Request) -> None:
    form = await request.form()
    if len(form.getlist("file")) > 1:
        raise AppError(
            "MULTIPLE_FILES",
            400,
            "Please upload only one PDF file at a time.",
        )


@router.post("/extract", dependencies=[Depends(enforce_extraction_rate_limit)])
async def extract(request: Request, file: UploadFile = File(...)) -> dict:
    """Validate and extract structured profile JSON without rendering yet."""
    await _ensure_single_file(request)
    settings = get_settings()
    data = file.file.read(settings.max_file_bytes + 1)

    def _run() -> dict:
        extracted = extract_text(file.filename, data)
        profile = extract_profile(extracted.text)
        return {
            "filename": file.filename or "resume.pdf",
            "profile": profile.model_dump(mode="json"),
        }

    return await run_in_threadpool(_run)


@router.post("/render")
def render(payload: RenderRequest) -> dict:
    """Render an already-extracted (and optionally edited) profile with no LLM call."""
    profile = sanitize_profile(payload.profile)
    if not is_meaningful(profile):
        raise AppError(
            "INSUFFICIENT_DATA",
            422,
            "Please include at least a name or one resume section before generating.",
        )
    return _store_rendered_portfolio(profile, payload.template, payload.accent)


@router.post("/generate", dependencies=[Depends(enforce_extraction_rate_limit)])
async def generate(
    request: Request,
    file: UploadFile = File(...),
    template: TemplateId = Form("modern"),
    accent: AccentId = Form("teal"),
) -> dict:
    await _ensure_single_file(request)
    settings = get_settings()

    # Read at most limit + 1 bytes so an enormous upload cannot exhaust memory.
    data = file.file.read(settings.max_file_bytes + 1)

    def _run() -> dict:
        extracted = extract_text(file.filename, data)
        profile = extract_profile(extracted.text)
        return _store_rendered_portfolio(profile, template, accent)

    return await run_in_threadpool(_run)


@router.get("/portfolio/{portfolio_id}/preview", response_class=HTMLResponse)
def preview(portfolio_id: str) -> HTMLResponse:
    item = _get_portfolio(portfolio_id)
    return HTMLResponse(
        content=item.html,
        headers={"Cache-Control": "no-store"},
    )


@router.get("/portfolio/{portfolio_id}/download")
def download(portfolio_id: str) -> Response:
    item = _get_portfolio(portfolio_id)
    return Response(
        content=item.html,
        media_type="text/html; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{item.filename}"',
            "Cache-Control": "no-store",
        },
    )


def _store_rendered_portfolio(
    profile: Profile, template: TemplateId, accent: AccentId
) -> dict:
    html = render_portfolio(profile, template=template, accent=accent)
    filename = build_download_filename(profile)
    portfolio_id = store.put(html, profile, filename, template=template, accent=accent)
    return {
        "portfolio_id": portfolio_id,
        "filename": filename,
        "profile": profile.model_dump(mode="json"),
        "template": template,
        "accent": accent,
        "preview_url": f"/api/portfolio/{portfolio_id}/preview",
        "download_url": f"/api/portfolio/{portfolio_id}/download",
    }


def _get_portfolio(portfolio_id: str):
    item = store.get(portfolio_id)
    if item is None:
        raise AppError(
            "PORTFOLIO_NOT_FOUND",
            404,
            "This portfolio isn't available anymore. Please generate it again.",
        )
    return item


def build_download_filename(profile: Profile) -> str:
    if profile.name:
        ascii_name = (
            unicodedata.normalize("NFKD", profile.name)
            .encode("ascii", "ignore")
            .decode("ascii")
            .lower()
        )
        slug = "".join(
            character if character.isascii() and character.isalnum() else "-"
            for character in ascii_name
        )
        slug = "-".join(part for part in slug.split("-") if part)[:60]
    else:
        slug = "resume"
    return f"{slug or 'resume'}-portfolio.html"
