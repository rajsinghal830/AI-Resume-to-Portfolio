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
  const rounded = mb >= 10 ? mb.toFixed(1) : mb.toFixed(2);
  return `${rounded.replace(/\.?0+$/, "")} MB`;
}

export function multipleFilesError(): UiError {
  return clientError(
    "MULTIPLE_FILES",
    "Drop or select a single PDF resume at a time.",
  );
}

/** Synchronous metadata check followed by %PDF- magic-byte header inspection. */
export async function validateResumeFile(file: File): Promise<UiError | null> {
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

  try {
    const headBytes = new Uint8Array(await file.slice(0, 1024).arrayBuffer());
    const headerText = new TextDecoder("latin1").decode(headBytes);
    if (!headerText.includes("%PDF-")) {
      return clientError(
        "INVALID_FILE_TYPE",
        `"${name}" does not have a valid PDF signature (%PDF-). Please export a real PDF.`,
      );
    }
  } catch {
    return clientError(
      "CORRUPT_PDF",
      `Could not read "${name}" in the browser. Please choose the file again.`,
    );
  }

  return null;
}
