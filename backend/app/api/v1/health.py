"""Health check endpoint.

A minimal liveness check for this milestone: confirms the API process is
up and can respond. Deeper readiness checks (verifying DB and Redis are
actually reachable, per `docs/architecture/observability.md`) are a
natural extension once real repositories exist — introducing them now,
before there's anything meaningful to check, would be premature.
"""

from __future__ import annotations

import asyncio
from functools import lru_cache
from pathlib import Path
from typing import Annotated

import redis.asyncio as redis
from alembic.config import Config
from alembic.script import ScriptDirectory
from fastapi import APIRouter, Depends, Response, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.exc import ProgrammingError

from app.core.config import Settings, get_settings
from app.infrastructure.cache.redis import get_redis_pool
from app.infrastructure.db.session import get_engine

router = APIRouter(tags=["health"])


def _resolve_alembic_ini() -> Path:
    """Locate the repository's ``alembic.ini`` regardless of process working directory."""
    cwd = Path.cwd()
    for candidate in (cwd / "alembic.ini", cwd / "backend" / "alembic.ini"):
        if candidate.is_file():
            return candidate.resolve()
    return (Path(__file__).resolve().parents[3] / "alembic.ini").resolve()


@lru_cache(maxsize=1)
def get_expected_alembic_heads() -> frozenset[str]:
    """Return the exact Alembic script head revision(s) expected by the deployed code."""
    alembic_ini = _resolve_alembic_ini()
    if not alembic_ini.is_file():
        msg = f"Alembic configuration file not found: {alembic_ini}"
        raise FileNotFoundError(msg)

    cfg = Config(str(alembic_ini))
    raw_script_location = cfg.get_main_option("script_location") or "alembic"
    script_path = Path(raw_script_location)
    if not script_path.is_absolute():
        script_path = (alembic_ini.parent / script_path).resolve()
    cfg.set_main_option("script_location", str(script_path))

    return frozenset(ScriptDirectory.from_config(cfg).get_heads())


class HealthResponse(BaseModel):
    """Shape of the health check response."""

    status: str
    service: str
    version: str


class ReadinessResponse(BaseModel):
    """Shape of the readiness check response."""

    status: str
    service: str
    version: str
    database: str
    alembic_head: str | None
    redis: str


@router.get("/health", response_model=HealthResponse, summary="Liveness check")
async def health(settings: Annotated[Settings, Depends(get_settings)]) -> HealthResponse:
    """Return a simple liveness signal.

    Used by Docker Compose / Azure App Service health probes (see
    `docs/architecture/deployment-architecture.md`) to determine whether
    this instance should keep receiving traffic.
    """
    return HealthResponse(status="ok", service=settings.project_name, version=settings.version)


def _is_missing_alembic_table_error(exc: Exception) -> bool:
    """Return True when querying ``alembic_version`` fails because the table does not exist."""
    if isinstance(exc, ProgrammingError):
        return True
    message = str(exc).lower()
    return "alembic_version" in message and (
        "does not exist" in message or "no such table" in message or "undefinedtable" in message
    )


async def _check_database_readiness() -> tuple[str, str | None, frozenset[str]]:
    """Verify PostgreSQL connectivity and read all applied Alembic revisions.

    Relies on the engine's ``pool_pre_ping=True`` for connection liveness on
    checkout, avoiding a redundant ``SELECT 1`` round trip before reading
    ``alembic_version``.
    """
    engine = get_engine()
    async with engine.connect() as conn:
        try:
            result = await conn.execute(text("SELECT version_num FROM alembic_version"))
        except Exception as exc:
            if not _is_missing_alembic_table_error(exc):
                raise
            applied_revisions = frozenset()
            alembic_head = "unmigrated"
        else:
            applied_revisions = frozenset(
                str(rev).strip() for rev in result.scalars().all() if rev and str(rev).strip()
            )
            alembic_head = ", ".join(sorted(applied_revisions)) if applied_revisions else None
    return "connected", alembic_head, applied_revisions


@router.get("/health/ready", response_model=ReadinessResponse, summary="Readiness check")
async def readiness(
    response: Response,
    settings: Annotated[Settings, Depends(get_settings)],
) -> ReadinessResponse:
    """Return readiness status verifying DB connectivity, exact Alembic head(s), and optional Redis."""
    try:
        db_status, alembic_head, applied_revisions = await asyncio.wait_for(
            _check_database_readiness(),
            timeout=settings.db_readiness_timeout_seconds,
        )
    except TimeoutError:
        db_status = "error: TimeoutError"
        alembic_head = None
        applied_revisions = frozenset()
    except Exception as exc:
        db_status = f"error: {type(exc).__name__}"
        alembic_head = None
        applied_revisions = frozenset()

    try:
        expected_heads = get_expected_alembic_heads()
    except Exception:
        expected_heads = frozenset()

    if not settings.redis_url:
        redis_status = "not_configured"
    else:
        redis_status = "error"
        client: redis.Redis | None = None
        try:
            pool = get_redis_pool()
            if pool is None:
                redis_status = "not_configured"
            else:
                client = redis.Redis(connection_pool=pool)
                if await asyncio.wait_for(client.ping(), timeout=2.0):
                    redis_status = "connected"
        except Exception as exc:
            redis_status = f"error: {type(exc).__name__}"
        finally:
            if client is not None:
                await client.aclose()

    migrations_current = bool(expected_heads) and applied_revisions == expected_heads
    db_ready = db_status == "connected" and migrations_current
    redis_ready = redis_status in {"connected", "not_configured"}
    overall_status = "ok" if db_ready and redis_ready else "degraded"
    if overall_status != "ok":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return ReadinessResponse(
        status=overall_status,
        service=settings.project_name,
        version=settings.version,
        database=db_status,
        alembic_head=alembic_head,
        redis=redis_status,
    )
