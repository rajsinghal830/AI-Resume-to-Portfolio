import json
from pathlib import Path

from app.schemas.profile import Profile
from app.services.renderer import render_portfolio

FIXTURES = Path(__file__).resolve().parent / "fixtures"


def load_fixture(name: str) -> Profile:
    return Profile.model_validate(json.loads((FIXTURES / name).read_text(encoding="utf-8")))


def test_full_profile_renders_all_sections() -> None:
    html = render_portfolio(load_fixture("profile_full.json"))

    assert "Alex Sharma" in html
    assert "Full Stack Developer" in html
    for section in ("about", "experience", "projects", "skills", "education", "credentials", "contact"):
        assert f'id="{section}"' in html
    assert "Nimbus Labs" in html
    assert "InsightBoard" in html
    assert "AWS Certified Cloud Practitioner" in html
    assert "mailto:alex.sharma@example.com" in html
    assert "https://github.com/alexsharma-dev" in html


def test_sparse_profile_hides_empty_sections() -> None:
    html = render_portfolio(load_fixture("profile_sparse.json"))

    assert "Priya Nair" in html
    assert 'id="education"' in html
    assert 'id="skills"' in html
    assert 'id="contact"' in html
    assert 'id="about"' not in html
    assert 'id="experience"' not in html
    assert 'id="projects"' not in html
    assert 'id="credentials"' not in html
    assert '<h2 id="experience-title">' not in html
    assert '<h2 id="projects-title">' not in html
    assert '<h2 id="credentials-title">' not in html
    assert "Featured Projects" not in html


def test_render_escapes_untrusted_text() -> None:
    profile = Profile(
        name="<script>alert(1)</script>",
        headline="Developer",
        about="<b>hi</b>",
    )
    html = render_portfolio(profile)

    assert "<script>alert(1)</script>" not in html
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in html
    assert "&lt;b&gt;hi&lt;/b&gt;" in html


def test_render_blocks_javascript_urls() -> None:
    profile = Profile.model_validate(
        {
            "name": "Test User",
            "links": [{"label": "Bad", "url": "javascript:alert(1)"}],
            "projects": [{"name": "P", "link": "javascript:alert(2)"}],
        }
    )
    html = render_portfolio(profile)

    assert "javascript:alert" not in html
    assert 'href="#"' in html


def test_empty_profile_renders_without_crashing() -> None:
    html = render_portfolio(Profile())

    assert "<!doctype html>" in html
    assert 'id="experience"' not in html
    assert "Portfolio" in html


def test_render_supports_all_templates_and_accents() -> None:
    profile = load_fixture("profile_full.json")
    for template_id in ("modern", "minimal", "bento"):
        html = render_portfolio(profile, template=template_id, accent="indigo")
        assert f'data-template="{template_id}"' in html
        assert 'data-accent="indigo"' in html
        assert "#4338ca" in html
        assert "Alex Sharma" in html
