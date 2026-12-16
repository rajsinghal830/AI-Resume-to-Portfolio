from fastapi import APIRouter, File, UploadFile
from fastapi.responses import HTMLResponse, Response

from app.config import get_settings
from app.core.exceptions import AppError
from app.schemas.profile import Profile
from app.services.llm_client import extract_profile
from app.services.pdf_extract import extract_text
from app.services.renderer import render_portfolio
from app.services.store import store

router = APIRouter(prefix="/api")


@router.get("/health")
def health() -> dict:
    settings = get_settings()
    return {"status": "ok", "llm_configured": bool(settings.gemini_api_key)}


@router.post("/generate")
def generate(file: UploadFile = File(...)) -> dict:
    settings = get_settings()

    # Read at most limit + 1 bytes so an enormous upload cannot exhaust memory.
    data = file.file.read(settings.max_file_bytes + 1)
    extracted = extract_text(file.filename, data)
    profile = extract_profile(extracted.text)
    html = render_portfolio(profile)
    filename = build_download_filename(profile)
    portfolio_id = store.put(html, profile, filename)

    return {
        "portfolio_id": portfolio_id,
        "filename": filename,
        "profile": profile.model_dump(mode="json"),
        "preview_url": f"/api/portfolio/{portfolio_id}/preview",
        "download_url": f"/api/portfolio/{portfolio_id}/download",
    }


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
        slug = "".join(
            character if character.isalnum() else "-"
            for character in profile.name.lower()
        )
        slug = "-".join(part for part in slug.split("-") if part)[:60]
    else:
        slug = "resume"
    return f"{slug or 'resume'}-portfolio.html"
