import type { GenerateResponse, HealthResponse } from "../types";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL?.trim() ?? "").replace(/\/+$/, "");

/** Resolve a backend API path against VITE_API_BASE_URL when configured. */
export function buildApiUrl(path: string): string {
  if (!API_BASE_URL || /^https?:\/\//i.test(path)) {
    return path;
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: string;

  constructor(code: string, status: number, message: string, details?: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

async function readApiError(response: Response): Promise<ApiError> {
  try {
    const payload: unknown = await response.json();
    if (payload && typeof payload === "object" && "error" in payload) {
      const error = (payload as { error?: unknown }).error;
      if (error && typeof error === "object") {
        const { code, message, details } = error as Record<string, unknown>;
        if (typeof code === "string") {
          return new ApiError(
            code,
            response.status,
            typeof message === "string" ? message : "The request failed.",
            typeof details === "string" ? details : undefined,
          );
        }
      }
    }
  } catch {
    // Non-JSON error body (proxy error, server crash) — fall through to a generic error.
  }

  return new ApiError(
    "HTTP_ERROR",
    response.status,
    `The server responded with status ${response.status}.`,
  );
}

export async function generatePortfolio(file: File): Promise<GenerateResponse> {
  const form = new FormData();
  form.append("file", file, file.name);

  let response: Response;
  try {
    response = await fetch(buildApiUrl("/api/generate"), {
      method: "POST",
      body: form,
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(
      "NETWORK_ERROR",
      0,
      "We couldn't reach the server. Check your connection and try again.",
    );
  }

  if (!response.ok) {
    throw await readApiError(response);
  }

  try {
    return (await response.json()) as GenerateResponse;
  } catch {
    throw new ApiError(
      "INTERNAL_ERROR",
      response.status,
      "We couldn't read the server's response.",
    );
  }
}

export async function checkHealth(signal?: AbortSignal): Promise<HealthResponse> {
  let response: Response;
  try {
    response = await fetch(buildApiUrl("/api/health"), {
      signal,
      headers: { Accept: "application/json" },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError("NETWORK_ERROR", 0, "The API is unreachable.");
  }

  if (!response.ok) {
    throw await readApiError(response);
  }

  try {
    return (await response.json()) as HealthResponse;
  } catch {
    throw new ApiError("INTERNAL_ERROR", response.status, "The health check returned invalid JSON.");
  }
}
