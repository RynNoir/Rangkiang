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


EMBED_DIM = 768  # must match vector(768) in db/migrations/001_knowledge_schema.sql
_EMBED_BATCH = 50


def embed(texts: list[str], task_type: str) -> list[list[float]]:
    """task_type: RETRIEVAL_DOCUMENT for stored chunks, RETRIEVAL_QUERY for user questions."""
    s = get_settings()
    vectors: list[list[float]] = []
    try:
        for i in range(0, len(texts), _EMBED_BATCH):
            resp = get_client().models.embed_content(
                model=s.gemini_embedding_model,
                contents=texts[i : i + _EMBED_BATCH],
                config=types.EmbedContentConfig(output_dimensionality=EMBED_DIM, task_type=task_type),
            )
            vectors += [e.values for e in resp.embeddings]
    except Exception as exc:
        log.warning("Gemini embedding failed: %s", type(exc).__name__)
        raise AIUnavailable("AI provider is unavailable") from exc
    if len(vectors) != len(texts) or any(len(v) != EMBED_DIM for v in vectors):
        raise AIUnavailable("AI returned an invalid embedding")
    return vectors


if __name__ == "__main__":
    # Manual connectivity check: python -m app.gemini
    print(f"model={get_settings().gemini_model} vertex={get_settings().gemini_use_vertex}")
    print(generate_text("Jawab satu kata saja: OK"))
