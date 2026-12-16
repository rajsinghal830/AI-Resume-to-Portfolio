import type {
  ExtractResponse,
  GenerateResponse,
  HealthResponse,
  RenderRequest,
} from "../types";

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

async function requestJson<T>(
  path: string,
  init: RequestInit,
  networkMessage: string,
  invalidJsonMessage: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(buildApiUrl(path), init);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError("NETWORK_ERROR", 0, networkMessage);
  }

  if (!response.ok) {
    throw await readApiError(response);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError("INTERNAL_ERROR", response.status, invalidJsonMessage);
  }
}

export async function extractResume(file: File): Promise<ExtractResponse> {
  const form = new FormData();
  form.append("file", file, file.name);
  return requestJson<ExtractResponse>(
    "/api/extract",
    {
      method: "POST",
      body: form,
      headers: { Accept: "application/json" },
    },
    "We couldn't reach the server. Check your connection and try again.",
    "We couldn't read the server's response.",
  );
}

export async function fetchSampleProfile(): Promise<ExtractResponse> {
  return requestJson<ExtractResponse>(
    "/api/sample",
    {
      method: "GET",
      headers: { Accept: "application/json" },
    },
    "We couldn't load the sample resume right now.",
    "The sample resume response was invalid.",
  );
}

export async function renderPortfolio(payload: RenderRequest): Promise<GenerateResponse> {
  return requestJson<GenerateResponse>(
    "/api/render",
    {
      method: "POST",
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    },
    "We couldn't reach the server to render your portfolio.",
    "We couldn't read the rendered portfolio response.",
  );
}

export async function checkHealth(signal?: AbortSignal): Promise<HealthResponse> {
  return requestJson<HealthResponse>(
    "/api/health",
    { signal, headers: { Accept: "application/json" } },
    "The API is unreachable.",
    "The health check returned invalid JSON.",
  );
}
