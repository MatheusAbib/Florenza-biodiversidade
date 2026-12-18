from fastapi import APIRouter, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings
from app.database.connection import get_engine
from app.schemas.health import HealthResponse, DatabaseHealthResponse

router = APIRouter(tags=["Sistema"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    settings = get_settings()

    return HealthResponse(
        status="online",
        application=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env
    )


@router.get("/health/database", response_model=DatabaseHealthResponse)
def database_health() -> DatabaseHealthResponse:
    try:
        engine = get_engine()

        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return DatabaseHealthResponse(
            status="connected",
            database=get_settings().db_name,
            engine="MariaDB" if engine.dialect.is_mariadb else "MySQL"
        )

    except (SQLAlchemyError, RuntimeError):
        raise HTTPException(
            status_code=503,
            detail="Banco de dados indisponivel."
        )