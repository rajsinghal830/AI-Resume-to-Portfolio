import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.api import routes
from app.config import Settings
from app.main import app
from app.schemas.profile import Profile
from app.services.rate_limit import extraction_rate_limiter
from app.services.store import PortfolioStore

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
    extraction_rate_limiter.reset()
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


def test_sample_endpoint_returns_prebuilt_profile() -> None:
    client = TestClient(app)
    response = client.get("/api/sample")
    assert response.status_code == 200
    payload = response.json()
    assert payload["filename"] == "alex-sharma-sample-resume.pdf"
    assert payload["profile"]["name"] == "Alex Sharma"
    assert len(payload["profile"]["experience"]) >= 1


def test_extract_then_render_supports_edits_templates_and_accents(monkeypatch) -> None:
    extraction_rate_limiter.reset()
    sample_profile = Profile.model_validate(
        json.loads((FIXTURES / "profile_full.json").read_text(encoding="utf-8"))
    )
    monkeypatch.setattr(routes, "extract_profile", lambda _text: sample_profile)

    client = TestClient(app)
    pdf_bytes = (SAMPLES / "full_resume.pdf").read_bytes()
    extract_res = client.post(
        "/api/extract",
        files={"file": ("full_resume.pdf", pdf_bytes, "application/pdf")},
    )
    assert extract_res.status_code == 200
    extracted_profile = extract_res.json()["profile"]

    # Edit profile and render with Creative Bento + Indigo without calling extract_profile again.
    extracted_profile["name"] = "  Alex   Edited  "
    extracted_profile["links"] = [{"label": "", "url": "github.com/alexedited"}]

    render_res = client.post(
        "/api/render",
        json={"profile": extracted_profile, "template": "bento", "accent": "indigo"},
    )
    assert render_res.status_code == 200
    rendered = render_res.json()
    assert rendered["filename"] == "alex-edited-portfolio.html"
    assert rendered["template"] == "bento"
    assert rendered["accent"] == "indigo"
    assert rendered["profile"]["name"] == "Alex Edited"
    assert rendered["profile"]["links"][0]["url"] == "https://github.com/alexedited"

    preview_html = client.get(rendered["preview_url"]).text
    download_html = client.get(rendered["download_url"]).text
    assert preview_html == download_html
    assert 'data-template="bento"' in preview_html
    assert 'data-accent="indigo"' in preview_html
    assert "Alex Edited" in preview_html


def test_render_rejects_empty_profile_and_invalid_template() -> None:
    client = TestClient(app)

    empty_res = client.post(
        "/api/render",
        json={"profile": {"name": "   "}, "template": "modern", "accent": "teal"},
    )
    assert empty_res.status_code == 422
    assert empty_res.json()["error"]["code"] == "INSUFFICIENT_DATA"

    bad_template = client.post(
        "/api/render",
        json={"profile": {"name": "Alex"}, "template": "invalid-theme", "accent": "teal"},
    )
    assert bad_template.status_code == 400
    assert bad_template.json()["error"]["code"] == "INVALID_REQUEST"


def test_extraction_rate_limit_blocks_excess_requests(monkeypatch) -> None:
    extraction_rate_limiter.reset()
    sample_profile = Profile.model_validate(
        json.loads((FIXTURES / "profile_full.json").read_text(encoding="utf-8"))
    )
    monkeypatch.setattr(routes, "extract_profile", lambda _text: sample_profile)
    monkeypatch.setattr(
        "app.services.rate_limit.get_settings",
        lambda: Settings(_env_file=None, rate_limit_requests=2, rate_limit_window_seconds=60),
    )

    client = TestClient(app)
    pdf_bytes = (SAMPLES / "full_resume.pdf").read_bytes()
    for _ in range(2):
        ok = client.post(
            "/api/extract",
            files={"file": ("full_resume.pdf", pdf_bytes, "application/pdf")},
        )
        assert ok.status_code == 200

    limited = client.post(
        "/api/extract",
        files={"file": ("full_resume.pdf", pdf_bytes, "application/pdf")},
    )
    assert limited.status_code == 429
    assert limited.json()["error"]["code"] == "RATE_LIMITED"
    extraction_rate_limiter.reset()


def test_portfolio_store_evicts_oldest_when_full() -> None:
    bounded = PortfolioStore(max_items=2)
    p = Profile(name="Test")
    id1 = bounded.put("<html>1</html>", p, "1.html")
    id2 = bounded.put("<html>2</html>", p, "2.html")
    id3 = bounded.put("<html>3</html>", p, "3.html")

    assert bounded.get(id1) is None
    assert bounded.get(id2) is not None
    assert bounded.get(id3) is not None


def test_multiple_files_in_extract_are_rejected() -> None:
    extraction_rate_limiter.reset()
    client = TestClient(app)
    pdf_bytes = (SAMPLES / "full_resume.pdf").read_bytes()
    response = client.post(
        "/api/extract",
        files=[
            ("file", ("one.pdf", pdf_bytes, "application/pdf")),
            ("file", ("two.pdf", pdf_bytes, "application/pdf")),
        ],
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "MULTIPLE_FILES"


def test_render_sanitizes_invalid_email_and_unsafe_links() -> None:
    client = TestClient(app)
    res = client.post(
        "/api/render",
        json={
            "profile": {
                "name": "Jane Doe",
                "contact": {"email": "not-an-email", "phone": None, "location": "Kota"},
                "links": [
                    {"label": "Bad", "url": "javascript:alert(1)"},
                    {"label": "Good", "url": "github.com/janedoe"},
                ],
            },
            "template": "minimal",
            "accent": "emerald",
        },
    )
    assert res.status_code == 200
    profile = res.json()["profile"]
    assert profile["contact"]["email"] is None
    assert profile["contact"]["location"] == "Kota"
    assert len(profile["links"]) == 1
    assert profile["links"][0]["url"] == "https://github.com/janedoe"


def test_expired_portfolio_returns_404_portfolio_not_found() -> None:
    client = TestClient(app)
    for suffix in ("preview", "download"):
        res = client.get(f"/api/portfolio/nonexistent123/{suffix}")
        assert res.status_code == 404
        assert res.json()["error"]["code"] == "PORTFOLIO_NOT_FOUND"


def test_download_handles_unicode_and_emoji_names_safely() -> None:
    client = TestClient(app)
    res = client.post(
        "/api/render",
        json={
            "profile": {"name": "Alex Müller-Łukasiewicz 🚀"},
            "template": "modern",
            "accent": "teal",
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["filename"].isascii()
    assert data["filename"].endswith("-portfolio.html")

    dl = client.get(data["download_url"])
    assert dl.status_code == 200
    assert data["filename"] in dl.headers.get("content-disposition", "")

    emoji_only = client.post(
        "/api/render",
        json={"profile": {"name": "🚀✨", "headline": "Developer"}},
    )
    assert emoji_only.status_code == 200
    assert emoji_only.json()["filename"] == "resume-portfolio.html"
