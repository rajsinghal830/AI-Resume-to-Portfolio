"""Generate the synthetic sample resumes used for testing.

Run from the backend directory:

    .venv\\Scripts\\python.exe scripts/make_sample_resumes.py

Writes full_resume.pdf, sparse_resume.pdf and scanned_resume.pdf into
/samples/resumes.  All people and companies here are fictional.
"""

from pathlib import Path

import pymupdf

PAGE_WIDTH = 595.0
PAGE_HEIGHT = 842.0
MARGIN = 54.0

NAVY = (0.07, 0.11, 0.18)
BODY = (0.16, 0.19, 0.24)
MUTED = (0.38, 0.42, 0.48)
ACCENT = (0.05, 0.36, 0.64)

SAMPLES_DIR = Path(__file__).resolve().parents[2] / "samples" / "resumes"


class ResumeWriter:
    def __init__(self) -> None:
        self.doc = pymupdf.open()
        self.page: pymupdf.Page | None = None
        self.y = MARGIN
        self._begin_page()

    def _begin_page(self) -> None:
        self.page = self.doc.new_page(width=PAGE_WIDTH, height=PAGE_HEIGHT)
        self.y = MARGIN

    def _wrap(self, text: str, font: str, size: float, width: float) -> list[str]:
        words = text.split()
        lines: list[str] = []
        current = ""
        for word in words:
            candidate = f"{current} {word}".strip()
            if pymupdf.get_text_length(candidate, fontname=font, fontsize=size) <= width:
                current = candidate
            else:
                if current:
                    lines.append(current)
                current = word
        if current:
            lines.append(current)
        return lines

    def line(
        self,
        text: str,
        *,
        size: float = 10.0,
        font: str = "helv",
        color: tuple[float, float, float] = BODY,
        indent: float = 0.0,
        leading: float = 1.42,
        space_before: float = 0.0,
    ) -> None:
        self.y += space_before
        width = PAGE_WIDTH - 2 * MARGIN - indent
        for wrapped in self._wrap(text, font, size, width):
            line_height = size * leading
            if self.y + line_height > PAGE_HEIGHT - MARGIN:
                self._begin_page()
            self.page.insert_text(  # type: ignore[union-attr]
                (MARGIN + indent, self.y + size),
                wrapped,
                fontname=font,
                fontsize=size,
                color=color,
            )
            self.y += line_height

    def two_col(
        self,
        left: str,
        right: str,
        *,
        size: float = 10.5,
        left_font: str = "hebo",
        right_size: float = 9.0,
        right_color: tuple[float, float, float] = MUTED,
        space_before: float = 8.0,
    ) -> None:
        self.y += space_before
        line_height = size * 1.4
        if self.y + line_height > PAGE_HEIGHT - MARGIN:
            self._begin_page()
        available = PAGE_WIDTH - 2 * MARGIN
        right_width = pymupdf.get_text_length(right, fontname="helv", fontsize=right_size)
        max_left = available - right_width - 14
        if pymupdf.get_text_length(left, fontname=left_font, fontsize=size) > max_left:
            left_size = size
            while (
                left_size > 8
                and pymupdf.get_text_length(left, fontname=left_font, fontsize=left_size) > max_left
            ):
                left_size -= 0.25
            size = left_size
        self.page.insert_text(  # type: ignore[union-attr]
            (MARGIN, self.y + size), left, fontname=left_font, fontsize=size, color=NAVY
        )
        self.page.insert_text(  # type: ignore[union-attr]
            (PAGE_WIDTH - MARGIN - right_width, self.y + size),
            right,
            fontname="helv",
            fontsize=right_size,
            color=right_color,
        )
        self.y += line_height

    def bullet(self, text: str) -> None:
        self.line(f"-  {text}", indent=10.0, size=9.8, leading=1.35, space_before=1.0)

    def section(self, title: str) -> None:
        self.y += 12.0
        if self.y + 22 > PAGE_HEIGHT - MARGIN:
            self._begin_page()
        self.page.insert_text(  # type: ignore[union-attr]
            (MARGIN, self.y + 10), title.upper(), fontname="hebo", fontsize=9.5, color=ACCENT
        )
        self.y += 15.0
        self.page.draw_line(  # type: ignore[union-attr]
            (MARGIN, self.y), (PAGE_WIDTH - MARGIN, self.y), color=(0.78, 0.82, 0.87), width=0.7
        )
        self.y += 6.0

    def gap(self, points: float = 6.0) -> None:
        self.y += points

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        self.doc.save(str(path))
        self.doc.close()


def build_full_resume(path: Path) -> None:
    w = ResumeWriter()
    w.line("Alex Sharma", size=23, font="hebo", color=NAVY, leading=1.2)
    w.line("Full Stack Developer", size=12.5, color=ACCENT, leading=1.5, space_before=1)
    w.line(
        "alex.sharma@example.com  |  +91 98765 43210  |  Bengaluru, India",
        size=9.2,
        color=MUTED,
        leading=1.5,
    )
    w.line(
        "github.com/alexsharma-dev  |  linkedin.com/in/alexsharma-dev  |  alexsharma.dev",
        size=9.2,
        color=MUTED,
        leading=1.4,
    )

    w.section("Professional Summary")
    w.line(
        "Full stack developer with 2 years of experience building and shipping web applications "
        "end to end. Comfortable across React frontends and FastAPI backends, with a focus on "
        "clean APIs, automated testing and measurable performance improvements.",
        size=9.9,
    )

    w.section("Education")
    w.two_col(
        "B.Tech in Computer Science and Engineering",
        "2020 - 2024",
        space_before=2,
    )
    w.line("Institute of Engineering and Technology, Jaipur  |  CGPA: 8.6/10", size=9.3, color=MUTED)
    w.line(
        "Coursework: Data Structures, Database Management Systems, Operating Systems, Computer Networks.",
        size=9.2,
        leading=1.35,
    )
    w.two_col("Senior Secondary (Science)", "2018 - 2020", size=10, space_before=7)
    w.line("Delhi Public School, Kota  |  92.4%", size=9.3, color=MUTED)

    w.section("Experience")
    w.two_col("Software Engineer", "Jan 2024 - Present", size=10.2, space_before=2)
    w.line("Nimbus Labs, Bengaluru", size=9.4, color=MUTED)
    w.bullet(
        "Built internal analytics dashboards in React and TypeScript used daily by 200+ operations staff."
    )
    w.bullet(
        "Designed and shipped REST APIs in FastAPI backed by PostgreSQL, including role-based access control."
    )
    w.bullet(
        "Reduced dashboard API p95 latency from 800 ms to 220 ms by adding query indexes and Redis caching."
    )
    w.bullet("Added a pytest suite and CI checks that cut regression bugs in releases.")

    w.two_col("Full Stack Developer Intern", "May 2023 - Jul 2023", size=10.2, space_before=9)
    w.line("PixelForge, Remote", size=9.4, color=MUTED)
    w.bullet(
        "Implemented a multi-step onboarding flow in React and TypeScript with client-side validation."
    )
    w.bullet("Integrated a payment gateway sandbox and wrote API contract tests with pytest.")
    w.bullet("Fixed accessibility issues from an audit, raising the Lighthouse score to 96.")

    w.section("Technical Skills")
    w.line("Languages: Python, TypeScript, JavaScript, SQL", size=9.8)
    w.line(
        "Frameworks and Libraries: React, FastAPI, Node.js, Express, Tailwind CSS",
        size=9.8,
    )
    w.line(
        "Tools and Platforms: Git, Docker, PostgreSQL, Redis, AWS (S3, EC2), Linux",
        size=9.8,
    )

    w.section("Projects")
    w.two_col("InsightBoard - Analytics dashboard for small businesses", "", space_before=2)
    w.line(
        "React, FastAPI, PostgreSQL, Docker  |  github.com/alexsharma-dev/insightboard",
        size=9.2,
        color=MUTED,
    )
    w.line(
        "Self-serve dashboard with CSV import, chart widgets and scheduled email reports. "
        "Handles roughly 50k rows per workspace without noticeable lag.",
        size=9.6,
    )
    w.two_col("CareerHub - Campus placement portal", "", space_before=9)
    w.line(
        "React, Node.js, Express, MongoDB  |  github.com/alexsharma-dev/careerhub",
        size=9.2,
        color=MUTED,
    )
    w.line(
        "Role-based portal where students track applications and coordinators publish openings. "
        "Includes resume upload and shortlisting status tracking.",
        size=9.6,
    )

    w.section("Certifications")
    w.two_col("AWS Certified Cloud Practitioner", "Amazon Web Services \u00b7 2023", space_before=2)
    w.two_col("Meta Front-End Developer Professional Certificate", "Coursera \u00b7 2024", space_before=6)

    w.section("Achievements")
    w.bullet("Winner, CodeSprint 2023 - institute-level 24-hour hackathon.")
    w.bullet("Solved 400+ data structures and algorithms problems on LeetCode.")
    w.bullet("Mentored 30 juniors as a teaching assistant for the web development club.")

    w.save(path)


def build_sparse_resume(path: Path) -> None:
    w = ResumeWriter()
    w.line("Priya Nair", size=23, font="hebo", color=NAVY, leading=1.2)
    w.line("Frontend Developer", size=12.5, color=ACCENT, leading=1.5, space_before=1)
    w.line(
        "priya.nair@example.com  |  +91 90000 12345  |  Chennai, India",
        size=9.2,
        color=MUTED,
        leading=1.5,
    )

    w.section("Education")
    w.two_col("B.Sc. Computer Science", "2019 - 2022", space_before=2)
    w.line("University of Madras, Chennai  |  8.1/10", size=9.4, color=MUTED)

    w.section("Technical Skills")
    w.line("HTML, CSS, JavaScript, React, Figma, Git", size=9.9)

    w.section("Languages")
    w.line("English, Tamil", size=9.9)

    w.save(path)


def build_scanned_resume(path: Path, source: Path) -> None:
    """Render the first page of the full resume to an image-only PDF."""
    source_doc = pymupdf.open(str(source))
    pixmap = source_doc[0].get_pixmap(dpi=120)
    source_doc.close()

    image_bytes = pixmap.tobytes("jpeg", jpg_quality=72)

    doc = pymupdf.open()
    page = doc.new_page(width=PAGE_WIDTH, height=PAGE_HEIGHT)
    page.insert_image(page.rect, stream=image_bytes)
    doc.save(str(path))
    doc.close()


def main() -> None:
    SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    full_path = SAMPLES_DIR / "full_resume.pdf"
    build_full_resume(full_path)
    build_sparse_resume(SAMPLES_DIR / "sparse_resume.pdf")
    build_scanned_resume(SAMPLES_DIR / "scanned_resume.pdf", full_path)
    for pdf in sorted(SAMPLES_DIR.glob("*.pdf")):
        print(f"{pdf.name}: {pdf.stat().st_size / 1024:.1f} KB")


if __name__ == "__main__":
    main()
