"""Validate an uploaded PDF and extract its text layer."""

from dataclasses import dataclass
from pathlib import Path
import re

import pymupdf

from app.config import get_settings
from app.core.exceptions import AppError


@dataclass(frozen=True)
class ExtractedPdf:
    text: str
    page_count: int


def extract_text(filename: str | None, data: bytes) -> ExtractedPdf:
    """Return cleaned text for a PDF, or raise AppError with a user-safe code.

    Checks run cheapest-first: empty -> size -> extension -> magic bytes ->
    open -> encryption -> text layer.
    """
    settings = get_settings()

    if not data:
        raise AppError(
            "EMPTY_FILE",
            400,
            "The uploaded file is empty. Please choose a PDF file.",
        )

    if len(data) > settings.max_file_bytes:
        size_mb = len(data) / (1024 * 1024)
        raise AppError(
            "FILE_TOO_LARGE",
            413,
            f"File is too large ({size_mb:.1f} MB). The maximum size is {settings.max_file_mb:g} MB.",
            details="Try compressing the PDF or exporting it again at a smaller size.",
        )

    if filename and Path(filename).suffix.lower() != ".pdf":
        raise AppError(
            "INVALID_FILE_TYPE",
            415,
            "Only PDF files are supported. Please upload a .pdf file.",
        )

    if b"%PDF-" not in data[:1024]:
        raise AppError(
            "INVALID_FILE_TYPE",
            415,
            "That file doesn't look like a valid PDF. Please upload a .pdf file.",
        )

    try:
        document = pymupdf.open(stream=data, filetype="pdf")
    except Exception:
        raise AppError(
            "CORRUPT_PDF",
            422,
            "This PDF is corrupted or unreadable. Please try exporting it again.",
        ) from None

    try:
        if document.needs_pass or document.is_encrypted:
            raise AppError(
                "ENCRYPTED_PDF",
                422,
                "This PDF is password-protected. Please upload an unlocked copy.",
            )

        page_count = document.page_count
        if page_count == 0:
            raise AppError(
                "CORRUPT_PDF",
                422,
                "This PDF has no readable pages. Please try another file.",
            )

        pages: list[str] = []
        for page in document:
            try:
                pages.append(page.get_text("text"))
            except Exception:
                raise AppError(
                    "CORRUPT_PDF",
                    422,
                    "This PDF could not be read. Please try exporting it again.",
                ) from None
    finally:
        document.close()

    text = _clean_text("\n\n".join(pages))
    alnum_chars = sum(character.isalnum() for character in text)
    if len(text) < settings.min_text_chars or alnum_chars < min(80, settings.min_text_chars):
        raise AppError(
            "NO_TEXT",
            422,
            "We couldn't read any text from this PDF. It may be scanned or image-only.",
            details="Upload a PDF with selectable text. Scanned documents need OCR before uploading.",
        )

    return ExtractedPdf(text=text, page_count=page_count)


def _clean_text(raw: str) -> str:
    text = raw.replace("\r\n", "\n").replace("\r", "\n").replace("\xa0", " ")
    text = "\n".join(line.rstrip() for line in text.split("\n"))
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()
