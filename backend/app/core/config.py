from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    app_name: str = "Florenza API"
    app_version: str = "0.1.0"
    app_env: str = "development"

    bioclip_enabled: bool = False
    plantnet_api_key: SecretStr | None = None

    db_host: str = "127.0.0.1"
    db_port: int = 3306
    db_name: str = "florenza"
    db_user: str = "florenza_app"
    db_password: SecretStr | None = None

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
