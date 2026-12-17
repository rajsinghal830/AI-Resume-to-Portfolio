from pathlib import Path

import pymupdf
import pytest

from app.config import get_settings
from app.core.exceptions import AppError
from app.services.pdf_extract import extract_text

SAMPLES = Path(__file__).resolve().parents[2] / "samples" / "resumes"


def read_sample(name: str) -> bytes:
    return (SAMPLES / name).read_bytes()


def test_full_resume_extracts_text() -> None:
    result = extract_text("full_resume.pdf", read_sample("full_resume.pdf"))
    assert "Alex Sharma" in result.text
    assert "Nimbus Labs" in result.text
    assert "github.com/alexsharma-dev" in result.text
    assert result.page_count >= 1
    assert len(result.text) > 1000


def test_sparse_resume_extracts_text() -> None:
    result = extract_text("sparse_resume.pdf", read_sample("sparse_resume.pdf"))
    assert "Priya Nair" in result.text
    assert "University of Madras" in result.text
    assert len(result.text) > get_settings().min_text_chars


def test_scanned_pdf_is_rejected() -> None:
    with pytest.raises(AppError) as excinfo:
        extract_text("scanned_resume.pdf", read_sample("scanned_resume.pdf"))
    assert excinfo.value.code == "NO_TEXT"


def test_empty_file_is_rejected() -> None:
    with pytest.raises(AppError) as excinfo:
        extract_text("empty.pdf", b"")
    assert excinfo.value.code == "EMPTY_FILE"


def test_non_pdf_bytes_are_rejected() -> None:
    with pytest.raises(AppError) as excinfo:
        extract_text("resume.pdf", b"this is plain text, not a pdf" * 50)
    assert excinfo.value.code == "INVALID_FILE_TYPE"


def test_non_pdf_extension_is_rejected() -> None:
    with pytest.raises(AppError) as excinfo:
        extract_text("resume.docx", read_sample("full_resume.pdf"))
    assert excinfo.value.code == "INVALID_FILE_TYPE"


def test_oversized_file_is_rejected() -> None:
    limit = get_settings().max_file_bytes
    with pytest.raises(AppError) as excinfo:
        extract_text("large.pdf", b"%PDF-" + b"0" * limit)
    assert excinfo.value.code == "FILE_TOO_LARGE"


def test_corrupt_pdf_is_rejected() -> None:
    with pytest.raises(AppError) as excinfo:
        extract_text("broken.pdf", b"%PDF-1.4\n" + b"not a real pdf body" * 40)
    assert excinfo.value.code == "CORRUPT_PDF"


def test_encrypted_pdf_is_rejected(tmp_path: Path) -> None:
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), "A locked resume with enough text to pass the length check." * 4)
    path = tmp_path / "locked.pdf"
    doc.save(
        str(path),
        encryption=pymupdf.PDF_ENCRYPT_AES_256,
        user_pw="secret",
        owner_pw="secret",
    )
    doc.close()

    with pytest.raises(AppError) as excinfo:
        extract_text("locked.pdf", path.read_bytes())
    assert excinfo.value.code == "ENCRYPTED_PDF"


def test_symbol_only_pdf_is_rejected(tmp_path: Path) -> None:
    doc = pymupdf.open()
    page = doc.new_page()
    page.insert_text((72, 72), (".... ---- ____ **** //// " * 15))
    path = tmp_path / "symbols.pdf"
    doc.save(str(path))
    doc.close()

    with pytest.raises(AppError) as excinfo:
        extract_text("symbols.pdf", path.read_bytes())
    assert excinfo.value.code == "NO_TEXT"
