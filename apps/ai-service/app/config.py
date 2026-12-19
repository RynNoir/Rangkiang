from functools import lru_cache

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    gemini_api_key: SecretStr = SecretStr("")
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_use_vertex: bool = False
    gemini_timeout_seconds: int = 60
    gemini_embedding_model: str = "gemini-embedding-001"  # batches 1:1; gemini-embedding-2 merges a batch into one vector
    ai_service_token: SecretStr = SecretStr("")
    # Empty = knowledge base disabled: retrieval returns nothing and answers say "not found".
    knowledge_database_url: SecretStr = SecretStr("")


@lru_cache
def get_settings() -> Settings:
    return Settings()
