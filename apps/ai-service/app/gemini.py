import logging
from functools import lru_cache
from typing import TypeVar

from google import genai
from google.genai import types
from pydantic import BaseModel, ValidationError

from app.config import get_settings

log = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)


class AIUnavailable(Exception):
    """Gemini failed, timed out, or returned output that does not match the schema."""


@lru_cache
def get_client() -> genai.Client:
    s = get_settings()
    key = s.gemini_api_key.get_secret_value()
    if not key:
        raise RuntimeError("GEMINI_API_KEY is not set")
    return genai.Client(
        api_key=key,
        vertexai=s.gemini_use_vertex,
        http_options=types.HttpOptions(timeout=s.gemini_timeout_seconds * 1000),
    )


def generate_text(prompt: str) -> str:
    resp = get_client().models.generate_content(model=get_settings().gemini_model, contents=prompt)
    return resp.text or ""


def generate_json(prompt: str, schema: type[T]) -> T:
    """Structured generation: Gemini must answer with JSON matching `schema`."""
    try:
        resp = get_client().models.generate_content(
            model=get_settings().gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_json_schema=schema.model_json_schema(),
            ),
        )
        return schema.model_validate_json(resp.text or "")
    except ValidationError as exc:
        log.warning("Gemini output did not match %s: %s", schema.__name__, exc.error_count())
        raise AIUnavailable("AI returned an invalid response") from exc
    except Exception as exc:  # SDK, network and timeout errors; message never includes the key
        log.warning("Gemini call failed: %s", type(exc).__name__)
        raise AIUnavailable("AI provider is unavailable") from exc


if __name__ == "__main__":
    # Manual connectivity check: python -m app.gemini
    print(f"model={get_settings().gemini_model} vertex={get_settings().gemini_use_vertex}")
    print(generate_text("Jawab satu kata saja: OK"))
