"""Alembic migration environment.

Configured for async SQLAlchemy (matching `app.infrastructure.db.session`)
and wired to read the database URL from application `Settings` rather than
a hardcoded value in `alembic.ini`, so migrations always target whichever
database the running environment is configured for.
"""

from __future__ import annotations

import asyncio
import socket
from logging.config import fileConfig

from alembic import context
from sqlalchemy import pool
from sqlalchemy.engine import Connection
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine

from app.core.config import get_settings, resolve_asyncpg_connect_config

# Imported for its side effect: every model module imports and registers
# itself against `Base.metadata` when this package is imported. Without
# this import, `Base.metadata` would be empty here (no model module would
# have been loaded yet) and `--autogenerate` would see no tables at all.
from app.infrastructure.db import models  # noqa: F401
from app.infrastructure.db.base import Base

# Alembic Config object, providing access to values in alembic.ini.
config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata

settings = get_settings()


def _resolve_db_url(url: str) -> str:
    if "@postgres:" in url:
        try:
            socket.gethostbyname("postgres")
            return url
        except socket.gaierror:
            return url.replace("@postgres:", "@localhost:")
    return url


alembic_database_url = _resolve_db_url(settings.migration_database_url)

# Escape `%` for ConfigParser interpolation safety when passwords contain
# percent-encoded characters; `config.get_main_option("sqlalchemy.url")`
# unescapes `%%` back to `%`.
config.set_main_option("sqlalchemy.url", alembic_database_url.replace("%", "%%"))


def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode (generates SQL without a live DB connection)."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def do_run_migrations(connection: Connection) -> None:
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


async def run_migrations_online() -> None:
    """Run migrations in 'online' mode against a live async database connection."""
    conn_cfg = resolve_asyncpg_connect_config(alembic_database_url)
    connectable: AsyncEngine = create_async_engine(
        conn_cfg.sqlalchemy_url,
        poolclass=pool.NullPool,
        connect_args=conn_cfg.connect_args,
    )

    async with connectable.connect() as connection:
        await connection.run_sync(do_run_migrations)

    await connectable.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    asyncio.run(run_migrations_online())
