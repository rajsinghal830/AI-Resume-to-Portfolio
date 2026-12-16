import type { UiError } from "../types";
import { ApiError } from "./api";

type ErrorCopy = { title: string; message: string };

const ERROR_COPY: Record<string, ErrorCopy> = {
  INVALID_FILE_TYPE: {
    title: "That file isn't a PDF",
    message: "Choose a PDF resume — other file types aren't supported.",
  },
  FILE_TOO_LARGE: {
    title: "This PDF is too large",
    message:
      "Your resume needs to be 5 MB or smaller. Try compressing it or exporting a lighter PDF.",
  },
  EMPTY_FILE: {
    title: "This file is empty",
    message: "The PDF has no content. Choose a different file.",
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
      "It may be a scanned image. Upload a text-based PDF exported from Word, Google Docs, or LaTeX.",
  },
  LLM_NOT_CONFIGURED: {
    title: "AI extraction isn't set up yet",
    message:
      "The server needs a Gemini API key before it can build portfolios. Add GEMINI_API_KEY to backend/.env and restart the API.",
  },
  LLM_UNAVAILABLE: {
    title: "The AI service didn't respond",
    message: "Gemini may be busy or temporarily unavailable. Wait a moment and try again.",
  },
  LLM_INVALID_OUTPUT: {
    title: "The AI response was incomplete",
    message:
      "We couldn't turn the model's reply into a profile. Please try again — a retry usually works.",
  },
  INSUFFICIENT_DATA: {
    title: "Not enough resume content",
    message:
      "We couldn't find a name plus any education, experience, skills, or projects in this PDF.",
  },
  INVALID_REQUEST: {
    title: "The upload didn't go through",
    message: "Please choose your PDF again and retry.",
  },
  PORTFOLIO_NOT_FOUND: {
    title: "This portfolio is no longer available",
    message: "It may have expired after a server restart. Upload your resume to generate it again.",
  },
  INTERNAL_ERROR: {
    title: "Something went wrong on our side",
    message:
      "Please try again in a moment. If it keeps failing, check the API terminal for details.",
  },
  NETWORK_ERROR: {
    title: "Can't reach the server",
    message:
      "Make sure the backend is running on port 8000, then try again.",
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
