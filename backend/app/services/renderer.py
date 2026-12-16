"""Render a canonical Profile into one self-contained HTML document.

The output has inline CSS, system fonts and no external requests, so the
downloaded file works offline and can be pushed to any static host as-is.
"""

from datetime import date
import re
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse

from jinja2 import Environment, FileSystemLoader

from app.schemas.profile import Profile

TemplateId = Literal["modern", "minimal", "bento"]
AccentId = Literal["teal", "indigo", "emerald", "amber", "rose", "slate"]

ACCENT_PRESETS: dict[AccentId, dict[str, dict[str, str]]] = {
    "teal": {
        "light": {
            "accent": "#0f766e",
            "accent_strong": "#0a5f59",
            "accent_soft": "#e2f0ed",
            "accent_border": "rgba(15, 118, 110, 0.24)",
            "on_accent": "#ffffff",
            "hero_glow_1": "rgba(15, 118, 110, 0.15)",
            "hero_ring": "rgba(15, 118, 110, 0.16)",
            "contact_bg": "linear-gradient(135deg, #0d1c20 0%, #0f2729 55%, #123336 100%)",
            "contact_accent": "#9af0e3",
            "contact_ink": "#06231f",
        },
        "dark": {
            "accent": "#63d6c5",
            "accent_strong": "#8fe7da",
            "accent_soft": "rgba(99, 214, 197, 0.12)",
            "accent_border": "rgba(99, 214, 197, 0.28)",
            "on_accent": "#05201d",
            "hero_glow_1": "rgba(99, 214, 197, 0.13)",
            "hero_ring": "rgba(99, 214, 197, 0.16)",
        },
    },
    "indigo": {
        "light": {
            "accent": "#4338ca",
            "accent_strong": "#3730a3",
            "accent_soft": "#e8e7fb",
            "accent_border": "rgba(67, 56, 202, 0.24)",
            "on_accent": "#ffffff",
            "hero_glow_1": "rgba(67, 56, 202, 0.14)",
            "hero_ring": "rgba(67, 56, 202, 0.16)",
            "contact_bg": "linear-gradient(135deg, #111329 0%, #191d3d 55%, #232852 100%)",
            "contact_accent": "#a5b4fc",
            "contact_ink": "#0f1024",
        },
        "dark": {
            "accent": "#818cf8",
            "accent_strong": "#a5b4fc",
            "accent_soft": "rgba(129, 140, 248, 0.14)",
            "accent_border": "rgba(129, 140, 248, 0.30)",
            "on_accent": "#0f1024",
            "hero_glow_1": "rgba(129, 140, 248, 0.14)",
            "hero_ring": "rgba(129, 140, 248, 0.18)",
        },
    },
    "emerald": {
        "light": {
            "accent": "#047857",
            "accent_strong": "#065f46",
            "accent_soft": "#e2f3ec",
            "accent_border": "rgba(4, 120, 87, 0.24)",
            "on_accent": "#ffffff",
            "hero_glow_1": "rgba(4, 120, 87, 0.14)",
            "hero_ring": "rgba(4, 120, 87, 0.16)",
            "contact_bg": "linear-gradient(135deg, #0b1c15 0%, #102b20 55%, #14382a 100%)",
            "contact_accent": "#6ee7b7",
            "contact_ink": "#052015",
        },
        "dark": {
            "accent": "#34d399",
            "accent_strong": "#6ee7b7",
            "accent_soft": "rgba(52, 211, 153, 0.13)",
            "accent_border": "rgba(52, 211, 153, 0.28)",
            "on_accent": "#052015",
            "hero_glow_1": "rgba(52, 211, 153, 0.13)",
            "hero_ring": "rgba(52, 211, 153, 0.16)",
        },
    },
    "amber": {
        "light": {
            "accent": "#b45309",
            "accent_strong": "#92400e",
            "accent_soft": "#faeedb",
            "accent_border": "rgba(180, 83, 9, 0.24)",
            "on_accent": "#ffffff",
            "hero_glow_1": "rgba(180, 83, 9, 0.13)",
            "hero_ring": "rgba(180, 83, 9, 0.16)",
            "contact_bg": "linear-gradient(135deg, #1f170d 0%, #2d2011 55%, #3b2a14 100%)",
            "contact_accent": "#fcd34d",
            "contact_ink": "#211505",
        },
        "dark": {
            "accent": "#f59e0b",
            "accent_strong": "#fbbf24",
            "accent_soft": "rgba(245, 158, 11, 0.13)",
            "accent_border": "rgba(245, 158, 11, 0.28)",
            "on_accent": "#1e1304",
            "hero_glow_1": "rgba(245, 158, 11, 0.13)",
            "hero_ring": "rgba(245, 158, 11, 0.17)",
        },
    },
    "rose": {
        "light": {
            "accent": "#be123c",
            "accent_strong": "#9f1239",
            "accent_soft": "#fce7ec",
            "accent_border": "rgba(190, 18, 60, 0.24)",
            "on_accent": "#ffffff",
            "hero_glow_1": "rgba(190, 18, 60, 0.13)",
            "hero_ring": "rgba(190, 18, 60, 0.16)",
            "contact_bg": "linear-gradient(135deg, #210e16 0%, #2f131e 55%, #3f1828 100%)",
            "contact_accent": "#fda4af",
            "contact_ink": "#240812",
        },
        "dark": {
            "accent": "#fb7185",
            "accent_strong": "#fda4af",
            "accent_soft": "rgba(251, 113, 133, 0.13)",
            "accent_border": "rgba(251, 113, 133, 0.28)",
            "on_accent": "#240812",
            "hero_glow_1": "rgba(251, 113, 133, 0.13)",
            "hero_ring": "rgba(251, 113, 133, 0.17)",
        },
    },
    "slate": {
        "light": {
            "accent": "#334155",
            "accent_strong": "#1e293b",
            "accent_soft": "#e9edf2",
            "accent_border": "rgba(51, 65, 85, 0.24)",
            "on_accent": "#ffffff",
            "hero_glow_1": "rgba(51, 65, 85, 0.12)",
            "hero_ring": "rgba(51, 65, 85, 0.15)",
            "contact_bg": "linear-gradient(135deg, #0f172a 0%, #1e293b 55%, #273449 100%)",
            "contact_accent": "#cbd5e1",
            "contact_ink": "#0f172a",
        },
        "dark": {
            "accent": "#94a3b8",
            "accent_strong": "#cbd5e1",
            "accent_soft": "rgba(148, 163, 184, 0.14)",
            "accent_border": "rgba(148, 163, 184, 0.28)",
            "on_accent": "#0f172a",
            "hero_glow_1": "rgba(148, 163, 184, 0.13)",
            "hero_ring": "rgba(148, 163, 184, 0.16)",
        },
    },
}

TEMPLATES_DIR = Path(__file__).resolve().parents[1] / "templates"

_env = Environment(
    loader=FileSystemLoader(str(TEMPLATES_DIR)),
    autoescape=True,
    trim_blocks=True,
    lstrip_blocks=True,
)
_env.filters["safe_url"] = lambda value: _safe_url(value)


def render_portfolio(
    profile: Profile,
    template: TemplateId = "modern",
    accent: AccentId = "teal",
) -> str:
    template_id: TemplateId = template if template in ("modern", "minimal", "bento") else "modern"
    accent_id: AccentId = accent if accent in ACCENT_PRESETS else "teal"
    doc_template = _env.get_template("portfolio.html.j2")
    return doc_template.render(
        profile=profile,
        nav=_nav_items(profile),
        initials=_initials(profile.name),
        phone_href=_phone_href(profile),
        year=date.today().year,
        template_id=template_id,
        accent_id=accent_id,
        accent_tokens=ACCENT_PRESETS[accent_id],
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
