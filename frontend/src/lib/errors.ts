import type { UiError } from "../types";
import { ApiError } from "./api";

type ErrorCopy = { title: string; message: string };

const ERROR_COPY: Record<string, ErrorCopy> = {
  INVALID_FILE_TYPE: {
    title: "That file isn't a PDF",
    message:
      "Only .pdf resumes with valid PDF headers are supported. Export your resume from Word, Google Docs, or Canva as a PDF and try again.",
  },
  MULTIPLE_FILES: {
    title: "Only one resume at a time",
    message: "Please select or drop a single PDF resume file.",
  },
  INVALID_RESUME: {
    title: "This PDF doesn't look like a resume",
    message:
      "Upload a student, fresher, or experienced CV/resume. Invoices, research papers, bank statements, books, and standalone certificates are not accepted.",
  },
  FILE_TOO_LARGE: {
    title: "This PDF is too large",
    message:
      "Your resume needs to be 5 MB or smaller. Compress images or re-export a lighter PDF, then upload it again.",
  },
  EMPTY_FILE: {
    title: "This file is empty",
    message: "The selected PDF is 0 bytes. Choose a complete resume PDF or try the sample resume.",
  },
  ENCRYPTED_PDF: {
    title: "This PDF is password-protected",
    message: "Remove the password, or export an unlocked copy, and upload it again.",
  },
  CORRUPT_PDF: {
    title: "We couldn't read this PDF",
    message:
      "The file looks damaged. Try exporting it again from your original editor and re-uploading.",
  },
  NO_TEXT: {
    title: "This PDF has no selectable text",
    message:
      "It appears to be a scanned image or flattened graphic. Upload a text-based PDF exported from Word, Google Docs, or LaTeX.",
  },
  RATE_LIMITED: {
    title: "Too many extraction requests",
    message:
      "You can keep editing details and switching templates freely — wait a short moment before extracting a new PDF.",
  },
  LLM_NOT_CONFIGURED: {
    title: "AI extraction isn't set up yet",
    message:
      "The server needs a Gemini API key before it can extract PDFs. You can still click Try sample resume to test portfolio generation.",
  },
  LLM_UNAVAILABLE: {
    title: "The AI service didn't respond",
    message:
      "Gemini is temporarily busy after automatic retries. Wait a moment and click retry, or try the sample resume.",
  },
  LLM_QUOTA_EXCEEDED: {
    title: "AI quota temporarily exhausted",
    message:
      "The Gemini free-tier quota limit was reached. Wait a minute and retry, or click Try Sample Resume.",
  },
  LLM_TIMEOUT: {
    title: "AI extraction timed out",
    message:
      "The AI model took too long to respond. Click retry — your selected file is still ready.",
  },
  LLM_INVALID_OUTPUT: {
    title: "The AI response was incomplete",
    message:
      "We couldn't turn the model's reply into a profile. Please try again — a retry usually works.",
  },
  INSUFFICIENT_DATA: {
    title: "Not enough resume content",
    message:
      "Include at least a name or one education, experience, skill, or project entry before generating.",
  },
  INVALID_REQUEST: {
    title: "The request didn't go through",
    message: "Please check your uploaded PDF or edited fields and retry.",
  },
  PORTFOLIO_NOT_FOUND: {
    title: "This portfolio is no longer available",
    message:
      "It may have expired after a server restart. Click Regenerate or upload your resume again.",
  },
  INTERNAL_ERROR: {
    title: "Something went wrong on our side",
    message: "Please try again in a moment.",
  },
  NETWORK_ERROR: {
    title: "Can't reach the server",
    message:
      "The API server isn't responding right now. If it is waking up from idle, wait a few seconds and try again.",
  },
};

const FALLBACK: ErrorCopy = {
  title: "We couldn't build your portfolio",
  message: "Something went wrong. Please try again.",
};

/** Build a UI error for a validation failure detected in the browser. */
export function clientError(code: string, details?: string): UiError {
  const copy = ERROR_COPY[code] ?? FALLBACK;
  return { code, title: copy.title, message: copy.message, details };
}

/** Convert anything thrown by the API layer into copy the alert can render. */
export function toUiError(error: unknown): UiError {
  if (error instanceof ApiError) {
    const copy = ERROR_COPY[error.code];
    if (copy) {
      return {
        code: error.code,
        title: copy.title,
        message: copy.message,
        // Client-side validation details are more useful than a generic server detail.
        details: error.status === 0 ? undefined : error.details,
      };
    }

    return {
      code: error.code,
      title: FALLBACK.title,
      message: error.message || FALLBACK.message,
      details: error.details,
    };
  }

  return { code: "UNKNOWN_ERROR", ...FALLBACK };
}
