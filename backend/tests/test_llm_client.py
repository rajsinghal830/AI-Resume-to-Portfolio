from types import SimpleNamespace

from google.genai import errors as genai_errors
import pytest

from app.config import Settings
from app.core.exceptions import AppError
from app.services import llm_client


class _FakeModels:
    def __init__(self, outcomes: list[object]) -> None:
        self._outcomes = outcomes
        self.calls = 0

    def generate_content(self, **_kwargs):
        self.calls += 1
        item = self._outcomes[self.calls - 1]
        if isinstance(item, Exception):
            raise item
        return SimpleNamespace(text=item)


def _valid_llm_json(name: str = "Jane Doe") -> str:
    return (
        '{"name": "' + name + '", "headline": "Engineer", "about": "", '
        '"contact": {"email": "", "phone": "", "location": ""}, "links": [], '
        '"education": [], "experience": [], '
        '"skills": [{"category": "Languages", "items": ["Python"]}], '
        '"projects": [], "certifications": [], "achievements": []}'
    )


def test_extract_profile_retries_on_transient_server_error(monkeypatch) -> None:
    llm_client.clear_extraction_cache()
    fake_models = _FakeModels(
        [
            genai_errors.ServerError(503, {"error": {"message": "busy"}}),
            _valid_llm_json("Retry Success"),
        ]
    )
    monkeypatch.setattr(
        llm_client.genai,
        "Client",
        lambda **_kwargs: SimpleNamespace(models=fake_models),
    )
    monkeypatch.setattr(llm_client.time, "sleep", lambda _s: None)

    settings = Settings(
        _env_file=None,
        gemini_api_key="test-key",
        llm_max_retries=2,
    )
    profile = llm_client.extract_profile("Jane Doe resume text " * 20, settings=settings)
    assert profile.name == "Retry Success"
    assert fake_models.calls == 2


def test_extract_profile_does_not_retry_non_429_client_error(monkeypatch) -> None:
    llm_client.clear_extraction_cache()
    fake_models = _FakeModels(
        [genai_errors.ClientError(400, {"error": {"message": "bad key"}})]
    )
    monkeypatch.setattr(
        llm_client.genai,
        "Client",
        lambda **_kwargs: SimpleNamespace(models=fake_models),
    )
    monkeypatch.setattr(llm_client.time, "sleep", lambda _s: None)

    settings = Settings(
        _env_file=None,
        gemini_api_key="test-key",
        llm_max_retries=2,
    )
    with pytest.raises(AppError) as excinfo:
        llm_client.extract_profile("Unique client error text " * 15, settings=settings)
    assert excinfo.value.code == "LLM_UNAVAILABLE"
    assert fake_models.calls == 1


def test_extract_profile_uses_cache_for_identical_resume_text(monkeypatch) -> None:
    llm_client.clear_extraction_cache()
    fake_models = _FakeModels([_valid_llm_json("Cached Candidate")])
    monkeypatch.setattr(
        llm_client.genai,
        "Client",
        lambda **_kwargs: SimpleNamespace(models=fake_models),
    )

    settings = Settings(_env_file=None, gemini_api_key="test-key")
    first = llm_client.extract_profile("Same resume content " * 20, settings=settings)
    second = llm_client.extract_profile("Same resume content " * 20, settings=settings)

    assert first.name == "Cached Candidate"
    assert second.name == "Cached Candidate"
    assert fake_models.calls == 1


def test_extract_profile_cache_expires_after_ttl(monkeypatch) -> None:
    llm_client.clear_extraction_cache()
    fake_models = _FakeModels(
        [_valid_llm_json("First Run"), _valid_llm_json("Fresh Run")]
    )
    monkeypatch.setattr(
        llm_client.genai,
        "Client",
        lambda **_kwargs: SimpleNamespace(models=fake_models),
    )

    clock = [100.0]
    monkeypatch.setattr(llm_client.time, "monotonic", lambda: clock[0])

    settings = Settings(_env_file=None, gemini_api_key="test-key")
    first = llm_client.extract_profile("TTL resume content " * 20, settings=settings)
    clock[0] += llm_client._CACHE_TTL_SECONDS + 1.0
    second = llm_client.extract_profile("TTL resume content " * 20, settings=settings)

    assert first.name == "First Run"
    assert second.name == "Fresh Run"
    assert fake_models.calls == 2
