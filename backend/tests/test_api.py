import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.api import routes
from app.config import Settings
from app.main import app
from app.schemas.profile import Profile

FIXTURES = Path(__file__).resolve().parent / "fixtures"
SAMPLES = Path(__file__).resolve().parents[2] / "samples" / "resumes"


def test_cors_origin_list_normalizes_whitespace_and_trailing_slashes() -> None:
    settings = Settings(
        _env_file=None,
        cors_origins=" https://app.vercel.app/ , http://localhost:5173/ , , http://127.0.0.1:5173 ",
    )
    assert settings.cors_origin_list == [
        "https://app.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]


def test_health_endpoint_returns_status() -> None:
    client = TestClient(app)
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert isinstance(payload["llm_configured"], bool)


def test_cors_headers_allow_configured_origin_and_block_unknown() -> None:
    client = TestClient(app)

    allowed = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:5173"

    blocked = client.options(
        "/api/health",
        headers={
            "Origin": "https://untrusted.example.com",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert "access-control-allow-origin" not in blocked.headers


def test_generate_preview_and_download_round_trip(monkeypatch) -> None:
    sample_profile = Profile.model_validate(
        json.loads((FIXTURES / "profile_full.json").read_text(encoding="utf-8"))
    )
    monkeypatch.setattr(routes, "extract_profile", lambda _text: sample_profile)

    client = TestClient(app)
    pdf_bytes = (SAMPLES / "full_resume.pdf").read_bytes()
    response = client.post(
        "/api/generate",
        files={"file": ("full_resume.pdf", pdf_bytes, "application/pdf")},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["filename"] == "alex-sharma-portfolio.html"
    assert data["preview_url"].startswith("/api/portfolio/")
    assert data["download_url"].startswith("/api/portfolio/")

    preview_res = client.get(data["preview_url"])
    assert preview_res.status_code == 200
    assert "text/html" in preview_res.headers["content-type"]
    assert preview_res.headers.get("cache-control") == "no-store"
    assert "Alex Sharma" in preview_res.text

    download_res = client.get(data["download_url"])
    assert download_res.status_code == 200
    assert 'attachment; filename="alex-sharma-portfolio.html"' in download_res.headers.get(
        "content-disposition", ""
    )
    assert "Alex Sharma" in download_res.text
