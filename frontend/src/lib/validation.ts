import type { UiError } from "../types";
import { clientError } from "./errors";

export const MAX_FILE_MB = 5;
export const MAX_FILE_BYTES = MAX_FILE_MB * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    const kb = bytes / 1024;
    return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  }
  const mb = bytes / (1024 * 1024);
  // Keep just enough precision: "5 MB", "5.01 MB", "12.4 MB".
  const rounded = mb >= 10 ? mb.toFixed(1) : mb.toFixed(2);
  return `${rounded.replace(/\.?0+$/, "")} MB`;
}

/** Client-side guard so obvious mistakes never need a round-trip to the API. */
export function validateResumeFile(file: File): UiError | null {
  const name = file.name || "This file";

  if (file.size === 0) {
    return clientError("EMPTY_FILE", `"${name}" is 0 bytes.`);
  }

  const looksLikePdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!looksLikePdf) {
    return clientError(
      "INVALID_FILE_TYPE",
      `"${name}" isn't a PDF. Only .pdf resumes are accepted.`,
    );
  }

  if (file.size > MAX_FILE_BYTES) {
    return clientError(
      "FILE_TOO_LARGE",
      `"${name}" is ${formatBytes(file.size)} — the limit is ${MAX_FILE_MB} MB.`,
    );
  }

  return null;
}
