"""Dev CLI: inspect PDF text extraction (and optionally the LLM profile).

Usage (from the backend directory):

    .venv\\Scripts\\python.exe scripts/try_parse.py ..\\samples\\resumes\\full_resume.pdf
    .venv\\Scripts\\python.exe scripts/try_parse.py ..\\samples\\resumes\\full_resume.pdf --llm
"""

import argparse
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.core.exceptions import AppError  # noqa: E402
from app.services.pdf_extract import extract_text  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Inspect resume PDF extraction.")
    parser.add_argument("files", nargs="+", help="Path(s) to PDF files")
    parser.add_argument(
        "--llm",
        action="store_true",
        help="Also run the LLM extraction pipeline (requires GEMINI_API_KEY)",
    )
    parser.add_argument(
        "--text",
        action="store_true",
        help="Print the full extracted text instead of a preview",
    )
    args = parser.parse_args()

    exit_code = 0
    for raw_path in args.files:
        path = Path(raw_path)
        payload: dict = {"file": str(path)}

        if not path.is_file():
            payload["error"] = {"code": "NOT_FOUND", "message": "File not found."}
            print(json.dumps(payload, indent=2))
            exit_code = 1
            continue

        try:
            result = extract_text(path.name, path.read_bytes())
        except AppError as exc:
            payload["error"] = {"code": exc.code, "message": exc.message}
            print(json.dumps(payload, indent=2))
            exit_code = 1
            continue

        payload.update(
            {
                "pages": result.page_count,
                "chars": len(result.text),
                "text": result.text if args.text else result.text[:500],
            }
        )

        if args.llm:
            from app.services.llm_client import extract_profile

            try:
                profile = extract_profile(result.text)
            except AppError as exc:
                payload["profile_error"] = {"code": exc.code, "message": exc.message}
                exit_code = 1
            else:
                payload["profile"] = profile.model_dump(mode="json")

        print(json.dumps(payload, indent=2, ensure_ascii=False))

    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
