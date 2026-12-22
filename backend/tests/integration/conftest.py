"""Fixtures shared by database integration tests.

These tests exercise a **real** PostgreSQL database — not mocks, not
SQLite (SQLite can't represent the JSONB/native-enum/UUID types this
schema actually uses in production, so testing against it would validate
the wrong thing). ``TEST_DATABASE_URL`` (or an isolated local ``*_test``
database) is expected to point at a real, disposable test database.

Architecture
------------
- Process-global isolation (`_isolate_integration_process_database`) runs once
  per pytest session, locking ``ENVIRONMENT='testing'``, ``os.environ``,
  ``get_settings()``, ``app.main.settings``, and ``get_engine()``/``get_session_factory()``
  to the validated integration-test configuration before any DB operation.
- Schema DDL (`_integration_database_schema`, session-scoped, non-autouse)
  runs ``Base.metadata.create_all`` ONCE at session start and
  ``Base.metadata.drop_all`` ONCE at session teardown using ``db_cfg.direct_url``
  (bypassing Neon PgBouncer `-pooler`, avoiding per-test DDL plan/enum-OID
  invalidation, and never triggering during ``test_migrations.py`` Neon skips).
- Each test receives its own function-scoped ``db_engine`` -> ``db_connection``
  (with an outer ``await connection.begin()`` transaction) -> ``db_session``
  using ``join_transaction_mode="create_savepoint"``. FastAPI routes invoking
  ``get_db_session()`` share that same externally managed ``db_connection``
  via ``get_session_factory``, turning per-request ``session.commit()`` calls
  into SAVEPOINT releases so ``db_connection`` teardown rolls back all writes
  cleanly across repositories and API requests alike.
"""

from __future__ import annotations

import asyncio
import os
from collections.abc import AsyncGenerator, Iterator

import pytest
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import (
    AsyncConnection,
    AsyncEngine,
    AsyncSession,
    AsyncTransaction,
    async_sessionmaker,
)

import app.infrastructure.db.session as db_session_module
from app.core.config import Settings, get_settings

# Imported for its side effect: registers all ORM models against
# Base.metadata before create_all()/drop_all() run below.
from app.infrastructure.db import models  # noqa: F401
from app.infrastructure.db.base import Base
from app.infrastructure.db.session import create_db_engine, dispose_engine, get_engine, get_session_factory
from tests.integration.db_safety import (
    IntegrationDatabaseConfig,
    assert_safe_for_destructive_schema_ops,
    isolated_integration_database_runtime,
    resolve_integration_database_config,
)


@pytest.fixture(scope="session", autouse=True)
def _isolate_integration_process_database() -> Iterator[IntegrationDatabaseConfig]:
    """Ensure every integration test, dependency, health endpoint, and app singleton uses isolated DB settings."""
    with isolated_integration_database_runtime() as db_cfg:
        yield db_cfg


@pytest.fixture(autouse=True)
async def _dispose_global_engine_between_tests() -> AsyncGenerator[None]:
    """Dispose any lazily created process-global test engine cleanly on the active test event loop."""
    try:
        yield
    finally:
        cache_info = getattr(get_engine, "cache_info", None)
        if callable(cache_info) and cache_info().currsize > 0:
            await dispose_engine()
        if callable(getattr(get_session_factory, "cache_clear", None)):
            get_session_factory.cache_clear()
        if callable(getattr(get_engine, "cache_clear", None)):
            get_engine.cache_clear()


def _validated_integration_settings() -> tuple[Settings, IntegrationDatabaseConfig]:
    """Resolve and validate isolated test DB settings before opening any engine."""
    fallback_db: str | None = None
    fallback_direct: str | None = None
    fallback_env: str | None = None
    base_settings: Settings | None = None
    try:
        base_settings = get_settings()
        fallback_db = base_settings.database_url
        fallback_direct = base_settings.direct_database_url
        fallback_env = base_settings.environment.value
    except ValidationError:
        base_settings = None

    db_cfg = resolve_integration_database_config(
        os.environ,
        fallback_database_url=fallback_db,
        fallback_direct_database_url=fallback_direct,
        fallback_environment=fallback_env,
    )
    assert_safe_for_destructive_schema_ops(db_cfg)
    if base_settings is not None:
        isolated_settings = base_settings.model_copy(
            update={
                "database_url": db_cfg.runtime_url,
                "direct_database_url": db_cfg.direct_url,
            }
        )
    else:
        isolated_settings = Settings(
            secret_key=os.environ.get("SECRET_KEY") or "integration-test-secret",
            environment=db_cfg.environment,
            database_url=db_cfg.runtime_url,
            direct_database_url=db_cfg.direct_url,
            _env_file=None,
        )
    return isolated_settings, db_cfg


def _direct_schema_settings(base_settings: Settings, db_cfg: IntegrationDatabaseConfig) -> Settings:
    """Return validated settings targeting ``db_cfg.direct_url`` for session DDL."""
    assert_safe_for_destructive_schema_ops(db_cfg)
    return base_settings.model_copy(
        update={
            "database_url": db_cfg.direct_url,
            "direct_database_url": db_cfg.direct_url,
        }
    )


async def _dispose_engine_safely(
    engine: AsyncEngine,
    primary_exc: BaseException | None,
) -> None:
    """Dispose ``engine`` cleanly without masking ``primary_exc``."""
    try:
        await engine.dispose()
    except Exception:
        if primary_exc is None:
            raise


async def _cleanup_engine_and_schema(
    engine: AsyncEngine,
    db_cfg: IntegrationDatabaseConfig,
    primary_exc: BaseException | None,
) -> None:
    """Safely drop schema (under guard) and guarantee engine disposal without masking primary_exc."""
    cleanup_exc: BaseException | None = None
    try:
        assert_safe_for_destructive_schema_ops(db_cfg)
        try:
            async with engine.begin() as conn:
                await conn.run_sync(Base.metadata.drop_all)
        except Exception as exc:
            cleanup_exc = exc
            if primary_exc is None:
                raise
    finally:
        try:
            await engine.dispose()
        except Exception:
            if primary_exc is None and cleanup_exc is None:
                raise


async def _setup_session_schema(
    direct_settings: Settings,
    db_cfg: IntegrationDatabaseConfig,
) -> None:
    """Create schema once via direct URL; drop/dispose cleanly on setup failure."""
    assert_safe_for_destructive_schema_ops(db_cfg)
    engine: AsyncEngine = create_db_engine(direct_settings)
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except BaseException as exc:
        await _cleanup_engine_and_schema(engine, db_cfg, exc)
        raise
    await _dispose_engine_safely(engine, primary_exc=None)


async def _teardown_session_schema(
    direct_settings: Settings,
    db_cfg: IntegrationDatabaseConfig,
) -> None:
    """Drop session schema once via direct URL and always dispose the temporary engine."""
    assert_safe_for_destructive_schema_ops(db_cfg)
    engine: AsyncEngine = create_db_engine(direct_settings)
    await _cleanup_engine_and_schema(engine, db_cfg, primary_exc=None)


@pytest.fixture(scope="session")
def _integration_database_schema(
    _isolate_integration_process_database: IntegrationDatabaseConfig,
) -> Iterator[IntegrationDatabaseConfig]:
    """Manage one schema create/drop lifecycle per pytest session over ``db_cfg.direct_url``."""
    test_settings, db_cfg = _validated_integration_settings()
    direct_settings = _direct_schema_settings(test_settings, db_cfg)
    asyncio.run(_setup_session_schema(direct_settings, db_cfg))
    try:
        yield db_cfg
    finally:
        asyncio.run(_teardown_session_schema(direct_settings, db_cfg))


@pytest.fixture
async def db_engine(_integration_database_schema: IntegrationDatabaseConfig) -> AsyncGenerator[AsyncEngine]:
    """Per-test engine on the active test event loop with session schema already created."""
    test_settings, db_cfg = _validated_integration_settings()
    assert_safe_for_destructive_schema_ops(db_cfg)
    engine: AsyncEngine = create_db_engine(test_settings)
    primary_exc: BaseException | None = None
    try:
        yield engine
    except BaseException as exc:
        if not isinstance(exc, GeneratorExit):
            primary_exc = exc
        raise
    finally:
        await _dispose_engine_safely(engine, primary_exc)


@pytest.fixture
async def db_connection(db_engine: AsyncEngine) -> AsyncGenerator[AsyncConnection]:
    """Per-test externally managed connection + rolled-back transaction shared with API requests."""
    connection = await db_engine.connect()
    original_get_session_factory = db_session_module.get_session_factory
    transaction: AsyncTransaction | None = None
    primary_exc: BaseException | None = None
    cleanup_exc: BaseException | None = None
    try:
        transaction = await connection.begin()
        bound_session_factory = async_sessionmaker(
            bind=connection,
            expire_on_commit=False,
            autoflush=False,
            join_transaction_mode="create_savepoint",
        )
        # Ensure FastAPI routes invoking `get_db_session()` share this exact outer
        # transaction (turning per-request commits into SAVEPOINT releases) while
        # leaving `app.dependency_overrides` and `lifespan` behavior intact.
        db_session_module.get_session_factory = lambda: bound_session_factory
        yield connection
    except BaseException as exc:
        if not isinstance(exc, GeneratorExit):
            primary_exc = exc
        raise
    finally:
        db_session_module.get_session_factory = original_get_session_factory
        try:
            if transaction is not None and transaction.is_active:
                await transaction.rollback()
        except Exception as exc:
            cleanup_exc = exc
            if primary_exc is None:
                raise
        finally:
            try:
                await connection.close()
            except Exception:
                if primary_exc is None and cleanup_exc is None:
                    raise


@pytest.fixture
async def db_session(db_connection: AsyncConnection) -> AsyncGenerator[AsyncSession]:
    """Per-test database session bound to ``db_connection`` inside a SAVEPOINT-isolated transaction.

    Tests may call ``session.flush()`` or invoke repository/API code calling
    ``session.commit()`` — with ``join_transaction_mode="create_savepoint"``,
    commits release the inner SAVEPOINT while keeping ``db_connection``'s outer
    transaction active until teardown rolls everything back.
    """
    session_factory = async_sessionmaker(
        bind=db_connection,
        expire_on_commit=False,
        join_transaction_mode="create_savepoint",
    )
    session = session_factory()
    primary_exc: BaseException | None = None
    try:
        yield session
    except BaseException as exc:
        if not isinstance(exc, GeneratorExit):
            primary_exc = exc
        raise
    finally:
        try:
            await session.close()
        except Exception:
            if primary_exc is None:
                raise
