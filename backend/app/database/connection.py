from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine, URL

from app.core.config import get_settings


@lru_cache
def get_engine() -> Engine:
    settings = get_settings()

    if settings.db_password is None:
        raise RuntimeError("Banco de dados nao configurado.")

    url = URL.create(
        drivername="mysql+pymysql",
        username=settings.db_user,
        password=settings.db_password.get_secret_value(),
        host=settings.db_host,
        port=settings.db_port,
        database=settings.db_name,
        query={"charset": "utf8mb4"}
    )

    return create_engine(
        url,
        pool_pre_ping=True,
        pool_recycle=1800,
        pool_size=5,
        max_overflow=10,
        connect_args={
            "connect_timeout": 10,
            "read_timeout": 30,
            "write_timeout": 30
        }
    )