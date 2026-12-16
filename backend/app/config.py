from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    """Runtime configuration loaded from environment / backend/.env."""

    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
        str_strip_whitespace=True,
    )

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    max_file_mb: float = 5.0
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    min_text_chars: int = 150
    llm_timeout_seconds: float = 30.0
    llm_max_retries: int = 2
    rate_limit_requests: int = 12
    rate_limit_window_seconds: int = 60
    max_stored_portfolios: int = 200

    @property
    def max_file_bytes(self) -> int:
        return int(self.max_file_mb * 1024 * 1024)

    @property
    def cors_origin_list(self) -> list[str]:
        return [
            origin.strip().rstrip("/")
            for origin in self.cors_origins.split(",")
            if origin.strip().rstrip("/")
        ]


@lru_cache
def get_settings() -> Settings:
    return Settings()
