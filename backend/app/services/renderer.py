"""Render a canonical Profile into one self-contained HTML document.

The output has inline CSS, system fonts and no external requests, so the
downloaded file works offline and can be pushed to any static host as-is.
"""

from datetime import date
import re
from pathlib import Path
from urllib.parse import urlparse

from jinja2 import Environment, FileSystemLoader

from app.schemas.profile import Profile

TEMPLATES_DIR = Path(__file__).resolve().parents[1] / "templates"

_env = Environment(
    loader=FileSystemLoader(str(TEMPLATES_DIR)),
    autoescape=True,
    trim_blocks=True,
    lstrip_blocks=True,
)
_env.filters["safe_url"] = lambda value: _safe_url(value)


def render_portfolio(profile: Profile) -> str:
    template = _env.get_template("portfolio.html.j2")
    return template.render(
        profile=profile,
        nav=_nav_items(profile),
        initials=_initials(profile.name),
        phone_href=_phone_href(profile),
        year=date.today().year,
    )


def _safe_url(value: object) -> str:
    """Only allow absolute http(s) URLs in links; everything else becomes '#'."""
    if not isinstance(value, str):
        return "#"
    parsed = urlparse(value.strip())
    if parsed.scheme in {"http", "https"} and parsed.netloc:
        return value
    return "#"


def _initials(name: str | None) -> str:
    if not name:
        return ""
    words = [word for word in re.split(r"\s+", name.strip()) if word]
    if not words:
        return ""
    if len(words) == 1:
        return words[0][:2].upper()
    return (words[0][0] + words[-1][0]).upper()


def _phone_href(profile: Profile) -> str | None:
    if not profile.contact or not profile.contact.phone:
        return None
    candidate = re.sub(r"[^\d+]", "", profile.contact.phone)
    if sum(character.isdigit() for character in candidate) < 6:
        return None
    return candidate


def _nav_items(profile: Profile) -> list[dict[str, str]]:
    items: list[dict[str, str]] = []
    if profile.about:
        items.append({"id": "about", "label": "About"})
    if profile.experience:
        items.append({"id": "experience", "label": "Experience"})
    if profile.projects:
        items.append({"id": "projects", "label": "Projects"})
    if profile.skills:
        items.append({"id": "skills", "label": "Skills"})
    if profile.education:
        items.append({"id": "education", "label": "Education"})
    if profile.certifications or profile.achievements:
        items.append({"id": "credentials", "label": "Credentials"})
    if profile.contact or profile.links:
        items.append({"id": "contact", "label": "Contact"})
    return items
