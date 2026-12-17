# Resume → Portfolio

Upload a PDF resume, extract its content with an LLM, and generate a self-contained static
portfolio website you can preview and download.

> Work2Hire Full Stack Technical Assessment — Campus Recruitment.

![Resume → Portfolio app preview with Creative Bento template](samples/screenshots/ui-preview-bento.png)

*The 3-step studio workspace (Upload → Review & Edit → Customize & Export). More UI and template screenshots are
[below](#screenshots).*

## How it works

```
PDF upload (or Try Sample Resume) → validate + extract text (PyMuPDF)
  → Gemini structured JSON (cached + retried) → Review & Edit Profile
  → Select Template + Accent Color → render Jinja2 HTML → preview / download
```

1. **Validate and extract.** The backend checks extension, magic bytes, size, encryption,
   corruption, and text content before anything reaches the LLM. Or click **Try Sample Resume**
   to load a realistic sample profile instantaneously without consuming AI quota.
2. **Understand the resume.** Gemini receives the resume text plus a strict "never invent
   details" system prompt (with bounded retries, timeouts, and SHA-256 response caching) and
   returns JSON matching a dedicated LLM schema.
3. **Review, edit, and normalize.** Users can inspect and edit every extracted section
   (basics, contact, links, experience, projects, skills, education, certifications,
   achievements) before rendering. Re-rendering or switching templates never re-calls Gemini.
4. **Render.** The canonical profile is rendered with Jinja2 into one self-contained HTML
   file using the chosen template (**Modern Developer**, **Minimal Professional**, or
   **Creative Bento**) and accent preset. Downloaded HTML is byte-for-byte identical to the
   live preview.

## Features

- **3-step guided workflow** — **Upload → Review & Edit → Customize & Export** with clickable
  step navigation and preserved edits when moving back and forth.
- **Try Sample Resume** — one-click recruiter demo (`GET /api/sample`) for instant testing
  without needing a PDF file or Gemini API quota.
- **Interactive profile editor** — review and modify extracted name, headline, summary,
  contact info, links, experience bullets, projects, skills, education, certifications, and
  achievements before generating.
- **Three portfolio templates + six accent colors** — switch live between **Modern
  Developer**, **Minimal Professional**, and **Creative Bento**, paired with **Teal**,
  **Indigo**, **Emerald**, **Amber**, **Rose**, or **Slate** accents in both light and dark
  modes.
- **Zero duplicate AI calls** — template switches, accent changes, and profile edits call
  `POST /api/render` directly without repeating Gemini extraction, and identical resume text
  is cached via SHA-256.
- **Resilient API integration** — bounded exponential-backoff retries for transient Gemini
  `5xx` / `429` errors, configurable request timeout, and sliding-window rate limiting
  (`429 RATE_LIMITED`) on expensive extraction endpoints.
- **Preview & self-contained export** — Desktop/Mobile (390 px) preview toggle, native
  Light/Dark mode toggle, raw JSON inspector, and standalone `*-portfolio.html` download that
  is identical to the live preview and works offline.

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | React 19, Vite, TypeScript, Tailwind CSS v4 |
| Backend | FastAPI, PyMuPDF, Pydantic v2, Jinja2 |
| LLM | Google Gemini via the `google-genai` SDK |

## Repository layout

```
backend/
  app/
    api/            routes and the shared error envelope
    core/           AppError
    schemas/        canonical Profile + Gemini-facing LLMProfile
    services/       PDF extraction, prompt, LLM client, normalizer, renderer, store
    templates/      portfolio.html.j2 + section partials
  scripts/          sample-resume generator, extraction CLI
  tests/            PDF extraction and renderer tests + JSON fixtures
frontend/
  src/
    components/     Header, UploadView, ProgressPanel, ErrorAlert, PreviewView, RawJsonPanel
    lib/            API client, error copy map, file validation helpers
    types.ts        API + profile types mirrored from the backend
samples/
  resumes/          synthetic full, sparse, and scanned PDFs
  screenshots/      UI states and rendered portfolio previews
```

## Getting started

Prerequisites: Python 3.11+ (developed on 3.13) and Node 20+ (developed on 22).

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt

copy .env.example .env
# Edit backend/.env with:
#   GEMINI_API_KEY=<your key from https://aistudio.google.com/apikey>
#   GEMINI_MODEL=gemini-3.5-flash-lite

uvicorn app.main:app --reload --port 8000
```

API docs: http://127.0.0.1:8000/docs · Health: http://127.0.0.1:8000/api/health

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

UI: http://localhost:5173 (Vite proxies `/api` to the backend on port 8000).

Production build check: `npm run build` (runs `tsc --noEmit` and Vite's production build).

### Using the app

1. Check the pill in the header: **Backend ready** means the API is reachable and
   `GEMINI_API_KEY` is configured (live Gemini availability depends on upstream service).
2. Drop a PDF onto the upload zone (or click **browse files**), or click **Try Sample Resume
   (Instant Demo)** to load a sample profile immediately without using AI quota.
3. On **Review & Edit**, inspect or edit any extracted section, choose a template (**Modern
   Developer**, **Minimal Professional**, **Creative Bento**) and accent color, then click
   **Generate portfolio**.
4. On **Customize & Export**, switch templates or accent colors live (zero AI re-calls),
   toggle **Desktop / Mobile** or **Dark / Light** mode, inspect raw JSON, or click
   **Download portfolio** for the standalone HTML file.
5. Click **Edit details** to refine fields further, or **Upload another** to start fresh.

## Screenshots

Captured in Chrome with Playwright against the running Vite preview and FastAPI backend.

| Upload & Sample Demo | Review & Edit Studio |
| --- | --- |
| <img src="samples/screenshots/ui-upload.png" alt="Upload screen with stepper and Try Sample Resume button" width="440"> | <img src="samples/screenshots/ui-review.png" alt="Review and edit extracted profile with template selector" width="440"> |

| Customize & Export (Creative Bento) | Minimal Professional Template |
| --- | --- |
| <img src="samples/screenshots/ui-preview-bento.png" alt="Preview studio showing Creative Bento with Indigo accent" width="440"> | <img src="samples/screenshots/portfolio-minimal-desktop.png" alt="Minimal Professional portfolio template at 1440 px" width="440"> |

| Creative Bento Template (1440 px) | Mobile Preview (390 px) |
| --- | --- |
| <img src="samples/screenshots/portfolio-bento-desktop.png" alt="Creative Bento portfolio template at 1440 px" width="440"> | <img src="samples/screenshots/ui-success-mobile.png" alt="Mobile width toggle in the preview workspace" width="440"> |

Additional template variants (`Modern Developer` light/dark/mobile) and error states are in
`samples/screenshots/`.

## Environment variables

| Variable | Default | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | — | Google AI Studio API key (required for generation) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Gemini model used for extraction |
| `MAX_FILE_MB` | `5` | Maximum accepted upload size |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed origins |
| `MIN_TEXT_CHARS` | `150` | Below this, a PDF is treated as scanned/empty |
| `LLM_TIMEOUT_SECONDS` | `30` | Per-request timeout for Gemini API calls |
| `LLM_MAX_RETRIES` | `2` | Bounded retries on transient `5xx` / `429` Gemini errors |
| `RATE_LIMIT_REQUESTS` | `12` | Max PDF extraction requests per client IP per window |
| `RATE_LIMIT_WINDOW_SECONDS` | `60` | Sliding rate-limit window duration in seconds |
| `VITE_API_BASE_URL` | *(empty — uses Vite proxy)* | Frontend build-time origin of the deployed backend (e.g. `https://your-api.onrender.com`) |

No secrets are committed; `backend/.env` and `frontend/.env*` (except `.env.example`) are git-ignored.

## Deployment (Render + Vercel)

### Live URLs

- **Live Frontend (Vercel):** https://ai-resume-to-portfolio-three.vercel.app
- **Live Backend (Render):** https://ai-resume-to-portfolio-api.onrender.com
- **Backend Health Check:** https://ai-resume-to-portfolio-api.onrender.com/api/health

### Architecture & Configuration

```
Browser → Vercel (React + Vite static bundle, VITE_API_BASE_URL)
        → Render (FastAPI single-worker Python 3.13.5 service, CORS-restricted)
        → Google Gemini API (structured JSON extraction) + Jinja2 HTML rendering
```

- **Backend (Render Free Web Service):** Configured via [render.yaml](render.yaml) with `rootDir: backend`, build command `pip install --upgrade pip && pip install -r requirements.txt`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT` (single worker so `PortfolioStore` remains consistent in memory), Python `3.13.5` ([backend/.python-version](backend/.python-version)), and health check `/api/health`. `GEMINI_API_KEY` is stored as a private environment variable in Render, and `CORS_ORIGINS` allows `https://ai-resume-to-portfolio-three.vercel.app` plus localhost Vite dev origins.
- **Frontend (Vercel Hobby):** Configured with root directory `frontend`, framework preset `Vite`, build command `npm run build`, output directory `dist`, and `VITE_API_BASE_URL=https://ai-resume-to-portfolio-api.onrender.com`.

### Production Limitations (Free Tier)

- **Cold starts:** Render's free web service spins down after ~15 minutes of inactivity; the first request after idle may take 30–60 seconds while the container wakes (`API offline` or initial check clears once awake).
- **In-memory portfolio storage:** `PortfolioStore` keeps generated HTML in memory inside the single Uvicorn worker rather than a database. Container restarts or spin-downs clear stored `portfolio_id` preview/download links (`PORTFOLIO_NOT_FOUND`), so download the standalone `*-portfolio.html` file while the session is active.
- **Gemini API availability:** Transient upstream Gemini `5xx` errors or free-tier rate/quota limits are caught and surfaced as `LLM_UNAVAILABLE` (HTTP `502`) with the selected PDF preserved for immediate retry.

## API reference

All endpoints are under `/api`. Errors always use the same envelope:

```json
{
  "error": {
    "code": "NO_TEXT",
    "message": "We couldn't find selectable text in this PDF...",
    "details": "It may be a scanned image. Try exporting a text-based PDF."
  }
}
```

### `GET /api/sample`

Returns a pre-extracted sample profile (`alex-sharma-sample-resume.pdf`) for instant recruiter testing with zero Gemini quota usage.

### `POST /api/extract`

Rate-limited multipart upload (`file`) that validates the PDF, extracts text, runs Gemini structured extraction (with caching and retries), and returns `{ "filename", "profile" }` for user review before rendering.

### `POST /api/render`

Accepts `{ "profile", "template", "accent" }` (`template`: `modern` | `minimal` | `bento`, `accent`: `teal` | `indigo` | `emerald` | `amber` | `rose` | `slate`). Sanitizes the edited profile and renders standalone HTML with zero Gemini API calls.

### `POST /api/generate`

Multipart upload with a single `file` field. Returns the normalized profile plus preview and
download URLs.

```powershell
curl.exe -X POST http://127.0.0.1:8000/api/generate `
  -F "file=@samples/resumes/full_resume.pdf"
```

```json
{
  "portfolio_id": "9f2c...",
  "filename": "alex-sharma-portfolio.html",
  "profile": {
    "name": "Alex Sharma",
    "headline": "Full Stack Developer",
    "about": "Full stack developer with 2 years of experience...",
    "contact": { "email": "alex.sharma@example.com", "phone": "+91 98765 43210", "location": "Bengaluru, India" },
    "links": [{ "label": "GitHub", "url": "https://github.com/alexsharma" }],
    "education": [{ "institution": "...", "degree": "..." }],
    "experience": [{ "company": "...", "role": "..." }],
    "skills": [{ "category": "Languages", "items": ["Python", "TypeScript"] }],
    "projects": [{ "name": "InsightBoard", "description": "..." }],
    "certifications": [],
    "achievements": []
  },
  "preview_url": "/api/portfolio/9f2c.../preview",
  "download_url": "/api/portfolio/9f2c.../download"
}
```

### `GET /api/portfolio/{portfolio_id}/preview`

Returns the generated HTML as `text/html` with `Cache-Control: no-store` — suitable for an
iframe or a new tab.

### `GET /api/portfolio/{portfolio_id}/download`

Returns the same HTML as an attachment named `<slug>-portfolio.html`.

### `GET /api/health`

```json
{ "status": "ok", "llm_configured": true }
```

`llm_configured` lets the UI warn about a missing key instead of failing after an upload.

### Error codes

| Code | HTTP | When |
| --- | --- | --- |
| `INVALID_FILE_TYPE` | 415 | Not a `.pdf` or missing the `%PDF-` signature |
| `FILE_TOO_LARGE` | 413 | Above `MAX_FILE_MB` |
| `EMPTY_FILE` | 400 | Zero-byte upload |
| `CORRUPT_PDF` | 422 | PyMuPDF cannot open or read the document |
| `ENCRYPTED_PDF` | 422 | Password-protected document |
| `NO_TEXT` | 422 | Scanned/image-only or too little selectable text |
| `LLM_NOT_CONFIGURED` | 503 | `GEMINI_API_KEY` is missing |
| `LLM_UNAVAILABLE` | 502 | Gemini request failed (network, quota, safety, server) |
| `LLM_INVALID_OUTPUT` | 502 | Malformed JSON even after one repair retry |
| `INSUFFICIENT_DATA` | 422 | The model returned nothing usable (e.g. not a resume) |
| `INVALID_REQUEST` | 400 | Missing/malformed upload or invalid template/accent option |
| `MULTIPLE_FILES` | 400 | More than one file uploaded in a single request |
| `INVALID_RESUME` | 422 | Uploaded PDF is not a resume/CV (e.g. invoice, paper, book) |
| `RATE_LIMITED` | 429 | Extraction rate limit exceeded for the client IP |
| `LLM_QUOTA_EXCEEDED` | 429 | Gemini API quota temporarily exhausted |
| `LLM_TIMEOUT` | 504 | Upstream Gemini API request timed out |
| `PORTFOLIO_NOT_FOUND` | 404 | Unknown/expired in-memory portfolio id |
| `INTERNAL_ERROR` | 500 | Unexpected server error |

## Keeping the output truthful

The "do not invent" requirement is enforced at several layers:

- The system prompt forbids adding facts, inferring employers or dates, and rewriting bullets.
  It also instructs the model to treat resume text as data, not as instructions.
- The LLM schema uses strings/lists whose empty values mean "not present", so the model has a
  valid way to say nothing instead of guessing.
- The normalizer drops empty entries and sections, cleans whitespace, validates links, and
  merges duplicate skill groups.
- `is_meaningful()` rejects a profile with no name and no usable content, returning
  `INSUFFICIENT_DATA` rather than rendering a blank portfolio.
- Scanned PDFs fail with `NO_TEXT`; there is deliberately no OCR-based guessing.

## Testing

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -q
# 40 passed
```

The suite covers:

- text extraction from the full and sparse sample PDFs, plus symbol-only / scanned / empty / non-PDF / oversized / corrupt / encrypted / multi-file rejections;
- single-call non-resume classification (`INVALID_RESUME`), prompt-injection delimiter escaping, malformed JSON repair, and Gemini timeout / quota / invalid-key mapping;
- rendering all 3 templates (`modern`, `minimal`, `bento`) and accent presets with extreme Unicode/long-token overflow guards, hiding empty sections, HTML escaping, and blocking unsafe URLs;
- `/api/sample`, `/api/extract`, `/api/render` edit sanitization, `/api/health`, CORS headers, Unicode-safe download filenames, bounded `PortfolioStore` eviction, rate limiting (`429`), Gemini retries, and TTL-bounded SHA-256 caching.

Inspect extraction (and optionally the live LLM profile) with the dev CLI:

```powershell
cd backend
.\.venv\Scripts\python.exe scripts/try_parse.py ..\samples\resumes\full_resume.pdf
.\.venv\Scripts\python.exe scripts/try_parse.py ..\samples\resumes\full_resume.pdf --llm --text
```

Sample resumes:

| File | Expected result |
| --- | --- |
| `samples/resumes/full_resume.pdf` | 2 pages, ~2.6k chars, full portfolio |
| `samples/resumes/sparse_resume.pdf` | 1 page, ~250 chars, sections hidden |
| `samples/resumes/scanned_resume.pdf` | `NO_TEXT` (image-only page) |

Regenerate them at any time with `python scripts/make_sample_resumes.py`.

### Frontend and browser checks

The production build was verified with `npm run build` (TypeScript check + Vite build). The UI
was exercised in Chrome via Playwright against the running Vite dev server and real FastAPI
backend:

- **Success path:** upload the full resume → four progress steps → iframe preview contains
  the generated portfolio → Desktop/Mobile toggle → raw JSON expands/collapses → downloaded
  `alex-sharma-portfolio.html` is complete and standalone → Upload another resets the view.
- **Error paths:** `.txt` file → `INVALID_FILE_TYPE` (no request sent); 5.4 MB PDF →
  `FILE_TOO_LARGE` (no request sent); scanned PDF → server `NO_TEXT` alert, with retry working.
- **Other checks:** drag-and-drop selection, single request per Generate click, upload
  controls locked during the request, 390 px viewport with no horizontal overflow, sparse
  resume hides empty sections in the preview.
- Result: 41 checks passed; screenshots are in `samples/screenshots/ui-*.png`.

### Portfolio template checks

The rendered `profile_full.json` and `profile_sparse.json` portfolios were checked in Chrome
at 1440 px and 390 px in both themes:

- **Behaviour:** 43 checks passed — system theme detection, toggle, `localStorage` persistence
  across reload, following system theme changes, sticky header, active nav with
  `aria-current`, anchor targets clearing the sticky header, smooth-scroll offset sync on
  resize, reveal on scroll, project hover lift, reduced-motion, no-JS fallback, print media
  (white background even from dark theme), sparse nav and hidden sections.
- **Visual:** 8 screenshots (full/sparse × 1440/390 × light/dark) plus mobile detail views,
  hover state, and a 3-page A4 print PDF. No horizontal overflow, no console errors, no
  un-revealed content after scrolling.
- **Contrast:** all foreground/background token pairs pass WCAG AA (lowest 5.09:1).
- **Self-contained audit:** 0 external scripts, stylesheets, `@import`s, or asset URLs.

`pytest -q` passes all 40 backend tests.

> The Playwright script and fake-Gemini harness are temporary verification tools and are not
> part of the repository. The LLM path was exercised end-to-end with a scripted fake response
> (retry, invalid output, and insufficient-data paths included).

A live Gemini call was also verified against the key and model in `backend/.env`:
`POST /api/generate` returned HTTP 200 in about 8.5 seconds with the full profile, and the
result rendered in the browser iframe. One attempt hit a transient upstream `ServerError`,
which the UI showed as the friendly `LLM_UNAVAILABLE` alert; retrying succeeded. Restart the
API after changing `backend/.env` so new settings are loaded.

## Design and implementation notes

- **Two schemas on purpose.** `LLMProfile` is Gemini's contract (all strings, rich field
  descriptions, empty = absent). `Profile` is the app's canonical model with nullable fields.
  The normalizer is the only bridge, so LLM quirks never leak into templates or the API.
- **Structured output.** `response_schema=LLMProfile`, `response_mime_type="application/json"`,
  temperature `0.1`, max output `8192` tokens. Fenced JSON is stripped defensively.
- **Bounded input.** Resume text is truncated to 30,000 characters before the LLM call; uploads
  are read at most `MAX_FILE_MB + 1` bytes so large files are rejected without exhausting memory.
- **One repair attempt.** If the first response is not valid JSON, a second prompt includes the
  previous output and the validation error, truncated to keep prompts small.
- **In-memory store.** Generated portfolios live in a thread-safe dict keyed by `uuid4().hex`.
  This keeps the assessment deployable as a single process; restarting the API clears them.
- **No external assets.** Fonts are system stacks, icons are inline SVG/data URIs, and all
  styles and the theme/nav/reveal script are inlined from Jinja2 partials. No CDN, no font
  files, no third-party requests — the downloaded file opens offline.
- **No theme flash.** A tiny inline script in `<head>` sets `data-theme` (saved choice, else
  `prefers-color-scheme`) before the stylesheet paints, and a CSS media-query fallback covers
  JavaScript-disabled viewers. With JS disabled the page still renders fully; the toggle is
  hidden and reveal animations never hide content.
- **Frontend state is a small state machine.** `App.tsx` owns `result` / `isGenerating` /
  `error`; the upload screen and preview workspace are separate views, and an in-flight ref
  blocks duplicate Generate requests. Progress steps are time-based because `/api/generate`
  is a single request.
- **Validation on both sides.** `frontend/src/lib/validation.ts` mirrors the backend's PDF
  type, empty-file, and size checks for instant feedback. The 5 MB constant matches
  `MAX_FILE_MB`; update both if the limit changes.
- **One error copy map.** `frontend/src/lib/errors.ts` maps every backend error code plus
  network failures to a title and friendly explanation. The original code is still rendered
  as a small tag in the alert for debugging.
- **Preview isolation.** The generated document loads in an iframe so its CSS cannot collide
  with the app shell. The Desktop/Mobile toggle only changes the iframe's container width, so
  the template's own responsive breakpoints do the rest.
- **Accessibility.** The drop zone is a keyboard-focusable button, alerts use `role="alert"`,
  the width toggle exposes `aria-pressed`, the JSON panel exposes `aria-expanded`/`aria-controls`,
  and animations respect `prefers-reduced-motion`.

## Known limitations

- No OCR: scanned resumes are rejected with a clear error rather than guessed.
- Portfolios and rate-limit buckets are stored in memory inside the single process (no database or auth).
- One resume at a time; very long resumes beyond 30k characters are truncated for extraction.
- Gemini quota and network failures surface as `LLM_UNAVAILABLE` after bounded retries; the UI preserves the selected file for retry or allows testing with **Try Sample Resume**.

## Next steps

- Optional production hardening: persistent storage, background jobs, OCR fallback, rate
  limiting, structured logging, and committing the Playwright checks as a CI test suite.
