"""Gemini-facing schema.

Gemini's structured output handles flat strings and lists more reliably than
nullable unions, so every field is a string / list of strings where an empty
value means "not present in the resume". ``app.services.normalizer`` converts
this into the canonical :class:`app.schemas.profile.Profile`.
"""

from pydantic import BaseModel, Field


class LLMContact(BaseModel):
    email: str = Field(default="", description="Email address exactly as written. Empty if absent.")
    phone: str = Field(default="", description="Phone number exactly as written. Empty if absent.")
    location: str = Field(
        default="",
        description="Candidate's own city/location from the resume header or contact line. Empty if absent.",
    )


class LLMLink(BaseModel):
    label: str = Field(
        default="",
        description="Short label such as GitHub, LinkedIn, Portfolio. Empty if unclear.",
    )
    url: str = Field(default="", description="A URL that appears in the resume. Empty if absent.")


class LLMEducationItem(BaseModel):
    institution: str = Field(default="", description="School, college or university name.")
    degree: str = Field(default="", description="Degree name exactly as written, e.g. B.Tech in CSE.")
    field: str = Field(default="", description="Field of study, only if stated separately.")
    start: str = Field(default="", description="Start year/date exactly as written. Empty if absent.")
    end: str = Field(default="", description="End year/date exactly as written. Empty if absent.")
    details: str = Field(
        default="",
        description="Grade, CGPA or one short detail line from the resume. Empty if absent.",
    )


class LLMExperienceItem(BaseModel):
    company: str = Field(default="", description="Employer name exactly as written.")
    role: str = Field(default="", description="Job title exactly as written.")
    start: str = Field(default="", description="Start date exactly as written. Empty if absent.")
    end: str = Field(default="", description="End date, or the word Present, as written. Empty if absent.")
    location: str = Field(default="", description="Work location if stated. Empty if absent.")
    bullets: list[str] = Field(
        default_factory=list,
        description="Responsibility/achievement lines copied from the resume, one per list item, "
        "with bullet characters removed. Do not paraphrase or add outcomes.",
    )


class LLMSkillGroup(BaseModel):
    category: str = Field(
        default="",
        description="Skill category as labelled in the resume (e.g. Languages, Frameworks). "
        "Empty if the resume gives a flat list.",
    )
    items: list[str] = Field(
        default_factory=list,
        description="Individual skills exactly as listed. Do not add skills that are not written.",
    )


class LLMProjectItem(BaseModel):
    name: str = Field(default="", description="Project name exactly as written.")
    description: str = Field(
        default="",
        description="The project description from the resume, lightly cleaned. Never invent features.",
    )
    tech: list[str] = Field(
        default_factory=list,
        description="Technologies listed for this project only. Empty if none are listed.",
    )
    link: str = Field(default="", description="Project URL if written in the resume. Empty otherwise.")


class LLMCertificationItem(BaseModel):
    name: str = Field(default="", description="Certification name exactly as written.")
    issuer: str = Field(default="", description="Issuing organisation if stated. Empty if absent.")
    year: str = Field(default="", description="Year/date if stated. Empty if absent.")
    link: str = Field(default="", description="Credential URL if written. Empty otherwise.")


class LLMProfile(BaseModel):
    is_resume: bool = Field(
        default=True,
        description="True if the document is a resume or CV (including student, fresher, "
        "experienced, or incomplete resumes). False if it is an unrelated document such as "
        "a research paper, invoice, bank statement, assignment, book, or standalone certificate.",
    )
    rejection_reason: str = Field(
        default="",
        description="When is_resume is false, a concise 1-sentence reason identifying what kind "
        "of non-resume document this is. Empty string when is_resume is true.",
    )
    name: str = Field(
        default="",
        description="Candidate's full name exactly as written in the resume header. Never a company name.",
    )
    headline: str = Field(
        default="",
        description="Professional title/tagline explicitly stated for the candidate. "
        "Empty string if the resume does not state one; do not infer it from a job title.",
    )
    about: str = Field(
        default="",
        description="Content of an About Me / Summary / Profile / Objective section. "
        "Empty string if no such section exists.",
    )
    contact: LLMContact = Field(default_factory=LLMContact)
    links: list[LLMLink] = Field(
        default_factory=list,
        description="Professional URLs written in the resume (GitHub, LinkedIn, portfolio). "
        "Never construct or guess a URL.",
    )
    education: list[LLMEducationItem] = Field(default_factory=list)
    experience: list[LLMExperienceItem] = Field(default_factory=list)
    skills: list[LLMSkillGroup] = Field(default_factory=list)
    projects: list[LLMProjectItem] = Field(default_factory=list)
    certifications: list[LLMCertificationItem] = Field(default_factory=list)
    achievements: list[str] = Field(
        default_factory=list,
        description="Achievement/award/honour lines from dedicated sections, copied as written.",
    )
