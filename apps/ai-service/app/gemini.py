from functools import lru_cache

from google import genai
from google.genai import types

from app.config import get_settings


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


if __name__ == "__main__":
    # Manual connectivity check: python -m app.gemini
    print(f"model={get_settings().gemini_model} vertex={get_settings().gemini_use_vertex}")
    print(generate_text("Jawab satu kata saja: OK"))
