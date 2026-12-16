"""Canonical, cleaned profile shape returned by the API and rendered into HTML.

A missing value is ``None`` / an empty list. The template must never print a
section that has no content.
"""

from pydantic import BaseModel, Field


class Contact(BaseModel):
    email: str | None = None
    phone: str | None = None
    location: str | None = None


class Link(BaseModel):
    label: str
    url: str


class EducationItem(BaseModel):
    institution: str | None = None
    degree: str | None = None
    field: str | None = None
    start: str | None = None
    end: str | None = None
    details: str | None = None


class ExperienceItem(BaseModel):
    company: str | None = None
    role: str | None = None
    start: str | None = None
    end: str | None = None
    location: str | None = None
    bullets: list[str] = Field(default_factory=list)


class SkillGroup(BaseModel):
    category: str | None = None
    items: list[str] = Field(default_factory=list)


class ProjectItem(BaseModel):
    name: str | None = None
    description: str | None = None
    tech: list[str] = Field(default_factory=list)
    link: str | None = None


class CertificationItem(BaseModel):
    name: str | None = None
    issuer: str | None = None
    year: str | None = None
    link: str | None = None


class Profile(BaseModel):
    name: str | None = None
    headline: str | None = None
    about: str | None = None
    contact: Contact | None = None
    links: list[Link] = Field(default_factory=list)
    education: list[EducationItem] = Field(default_factory=list)
    experience: list[ExperienceItem] = Field(default_factory=list)
    skills: list[SkillGroup] = Field(default_factory=list)
    projects: list[ProjectItem] = Field(default_factory=list)
    certifications: list[CertificationItem] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)
