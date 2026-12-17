"""Convert the Gemini-facing profile into the canonical profile.

Also the single place that decides what counts as "empty": blank strings are
dropped, list items with no meaningful content are discarded, and duplicate
URLs/skills/bullets are removed. The renderer can then trust every remaining
value.
"""

import re
from urllib.parse import urlparse

from app.schemas.llm_profile import (
    LLMCertificationItem,
    LLMContact,
    LLMEducationItem,
    LLMExperienceItem,
    LLMLink,
    LLMProfile,
    LLMProjectItem,
    LLMSkillGroup,
)
from app.schemas.profile import (
    CertificationItem,
    Contact,
    EducationItem,
    ExperienceItem,
    Link,
    Profile,
    ProjectItem,
    SkillGroup,
)

_BULLET_PREFIX = re.compile(r"^[\s\u2022\u25cf\u25aa\u2023\u2043\-–—*]+")


def sanitize_profile(profile: Profile) -> Profile:
    """Re-apply canonical cleanup and URL validation to a user-edited Profile."""
    return normalize(
        LLMProfile(
            name=profile.name or "",
            headline=profile.headline or "",
            about=profile.about or "",
            contact=LLMContact(
                email=(profile.contact.email or "") if profile.contact else "",
                phone=(profile.contact.phone or "") if profile.contact else "",
                location=(profile.contact.location or "") if profile.contact else "",
            ),
            links=[
                LLMLink(label=item.label or "", url=item.url or "")
                for item in profile.links
            ],
            education=[
                LLMEducationItem(
                    institution=item.institution or "",
                    degree=item.degree or "",
                    field=item.field or "",
                    start=item.start or "",
                    end=item.end or "",
                    details=item.details or "",
                )
                for item in profile.education
            ],
            experience=[
                LLMExperienceItem(
                    company=item.company or "",
                    role=item.role or "",
                    start=item.start or "",
                    end=item.end or "",
                    location=item.location or "",
                    bullets=list(item.bullets),
                )
                for item in profile.experience
            ],
            skills=[
                LLMSkillGroup(category=group.category or "", items=list(group.items))
                for group in profile.skills
            ],
            projects=[
                LLMProjectItem(
                    name=item.name or "",
                    description=item.description or "",
                    tech=list(item.tech),
                    link=item.link or "",
                )
                for item in profile.projects
            ],
            certifications=[
                LLMCertificationItem(
                    name=item.name or "",
                    issuer=item.issuer or "",
                    year=item.year or "",
                    link=item.link or "",
                )
                for item in profile.certifications
            ],
            achievements=list(profile.achievements),
        )
    )


def normalize(raw: LLMProfile) -> Profile:
    return Profile(
        name=_text(raw.name),
        headline=_text(raw.headline),
        about=_text(raw.about),
        contact=_contact(raw),
        links=_links(raw),
        education=_education(raw),
        experience=_experience(raw),
        skills=_skills(raw),
        projects=_projects(raw),
        certifications=_certifications(raw),
        achievements=_achievements(raw),
    )


def is_meaningful(profile: Profile) -> bool:
    return any(
        [
            profile.name,
            profile.headline,
            profile.about,
            profile.contact,
            profile.links,
            profile.education,
            profile.experience,
            profile.skills,
            profile.projects,
            profile.certifications,
            profile.achievements,
        ]
    )


def _text(value: str | None) -> str | None:
    if not value:
        return None
    cleaned = value.replace("\xa0", " ")
    cleaned = re.sub(r"[ \t\f\v]+", " ", cleaned)
    cleaned = "\n".join(line.strip() for line in cleaned.splitlines())
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned).strip()
    return cleaned or None


def _bullet_text(value: str | None) -> str | None:
    if not value:
        return None
    return _text(_BULLET_PREFIX.sub("", value))


def _unique(values: list[str]) -> list[str]:
    seen: set[str] = set()
    result: list[str] = []
    for value in values:
        key = value.casefold()
        if key in seen:
            continue
        seen.add(key)
        result.append(value)
    return result


def _url(value: str | None) -> str | None:
    url = _text(value)
    if not url:
        return None
    url = url.strip("<>()[]\"'").rstrip(".,;:")
    if url.lower().startswith("www."):
        url = "https://" + url
    elif not re.match(r"^https?://", url, re.IGNORECASE):
        if re.match(r"^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}(/|$)", url, re.IGNORECASE):
            url = "https://" + url
        else:
            return None
    if re.search(r"\s", url):
        return None
    return url


def _label_from_url(url: str) -> str:
    host = urlparse(url).netloc.lower().removeprefix("www.")
    if "github." in host:
        return "GitHub"
    if "linkedin." in host:
        return "LinkedIn"
    if "gitlab." in host:
        return "GitLab"
    if host in {"x.com", "twitter.com"}:
        return "X"
    return host or "Link"


def _email(value: str | None) -> str | None:
    email = _text(value)
    if not email or re.search(r"\s", email) or not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        return None
    return email


def _contact(raw: LLMProfile) -> Contact | None:
    contact = Contact(
        email=_email(raw.contact.email),
        phone=_text(raw.contact.phone),
        location=_text(raw.contact.location),
    )
    if not any([contact.email, contact.phone, contact.location]):
        return None
    return contact


def _links(raw: LLMProfile) -> list[Link]:
    links: list[Link] = []
    seen: set[str] = set()
    for item in raw.links:
        url = _url(item.url)
        if not url or url.casefold() in seen:
            continue
        seen.add(url.casefold())
        label = _text(item.label) or _label_from_url(url)
        links.append(Link(label=label, url=url))
    return links


def _education(raw: LLMProfile) -> list[EducationItem]:
    items: list[EducationItem] = []
    for entry in raw.education:
        institution = _text(entry.institution)
        degree = _text(entry.degree)
        field = _text(entry.field)
        if not any([institution, degree, field]):
            continue
        items.append(
            EducationItem(
                institution=institution,
                degree=degree,
                field=field,
                start=_text(entry.start),
                end=_text(entry.end),
                details=_text(entry.details),
            )
        )
    return items


def _experience(raw: LLMProfile) -> list[ExperienceItem]:
    items: list[ExperienceItem] = []
    for entry in raw.experience:
        company = _text(entry.company)
        role = _text(entry.role)
        bullets = _unique([text for text in map(_bullet_text, entry.bullets) if text])
        if not any([company, role, bullets]):
            continue
        items.append(
            ExperienceItem(
                company=company,
                role=role,
                start=_text(entry.start),
                end=_text(entry.end),
                location=_text(entry.location),
                bullets=bullets,
            )
        )
    return items


def _skills(raw: LLMProfile) -> list[SkillGroup]:
    merged: dict[str, SkillGroup] = {}
    for group in raw.skills:
        items = _unique([text for text in map(_text, group.items) if text])
        if not items:
            continue
        category = _text(group.category)
        key = category.casefold() if category else ""
        existing = merged.get(key)
        if existing:
            existing.items = _unique([*existing.items, *items])
        else:
            merged[key] = SkillGroup(category=category, items=items)
    return list(merged.values())


def _projects(raw: LLMProfile) -> list[ProjectItem]:
    items: list[ProjectItem] = []
    for entry in raw.projects:
        name = _text(entry.name)
        description = _text(entry.description)
        if not any([name, description]):
            continue
        items.append(
            ProjectItem(
                name=name,
                description=description,
                tech=_unique([text for text in map(_text, entry.tech) if text]),
                link=_url(entry.link),
            )
        )
    return items


def _certifications(raw: LLMProfile) -> list[CertificationItem]:
    items: list[CertificationItem] = []
    for entry in raw.certifications:
        name = _text(entry.name)
        if not name:
            continue
        items.append(
            CertificationItem(
                name=name,
                issuer=_text(entry.issuer),
                year=_text(entry.year),
                link=_url(entry.link),
            )
        )
    return items


def _achievements(raw: LLMProfile) -> list[str]:
    return _unique([text for text in map(_bullet_text, raw.achievements) if text])
