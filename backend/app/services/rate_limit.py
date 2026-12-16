"""Lightweight in-memory sliding-window rate limiter for LLM endpoints."""

from collections import defaultdict, deque
from threading import Lock
import time

from fastapi import Request

from app.config import get_settings
from app.core.exceptions import AppError


class RateLimiter:
    """Per-client sliding-window request limiter."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str, limit: int, window_seconds: int) -> None:
        if limit <= 0 or window_seconds <= 0:
            return
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= limit:
                retry_after = max(1, int(bucket[0] + window_seconds - now) + 1)
                raise AppError(
                    "RATE_LIMITED",
                    429,
                    "Too many extraction requests. Please wait a moment and try again.",
                    details=f"Rate limit reached ({limit} requests per {window_seconds}s). Retry in ~{retry_after}s.",
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


extraction_rate_limiter = RateLimiter()


def enforce_extraction_rate_limit(request: Request) -> None:
    """FastAPI dependency that throttles expensive PDF/LLM extraction routes."""
    settings = get_settings()
    forwarded = request.headers.get("x-forwarded-for", "")
    client_ip = forwarded.split(",")[0].strip() if forwarded else ""
    if not client_ip:
        client_ip = request.client.host if request.client else "unknown"
    extraction_rate_limiter.check(
        client_ip,
        limit=settings.rate_limit_requests,
        window_seconds=settings.rate_limit_window_seconds,
    )
