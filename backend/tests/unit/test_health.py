"""Tests for /api/v1/health, /api/v1/health/ready, and Redis lifecycle helpers."""

from __future__ import annotations

import asyncio
from collections.abc import Sequence
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi import FastAPI
from httpx import AsyncClient
from pydantic import ValidationError
from sqlalchemy.exc import OperationalError, ProgrammingError

from app.api.v1.health import (
    _check_database_readiness,
    get_expected_alembic_heads,
)
from app.core.config import Settings, get_settings
from app.infrastructure.cache.redis import dispose_redis_pool, get_redis_client, get_redis_pool


def _make_fake_engine(
    *,
    applied_revisions: Sequence[str] | None = ("8e5f2a1b9c3d",),
    missing_alembic_table: bool = False,
    connect_error: Exception | None = None,
) -> MagicMock:
    conn = MagicMock()

    async def execute(stmt, *args, **kwargs):
        sql = str(stmt)
        if "alembic_version" in sql:
            if missing_alembic_table:
                raise RuntimeError("relation alembic_version does not exist")
            scalars_mock = MagicMock()
            scalars_mock.all.return_value = list(applied_revisions or ())
            res = MagicMock()
            res.scalars.return_value = scalars_mock
            return res
        return MagicMock()

    conn.execute = AsyncMock(side_effect=execute)

    ctx = MagicMock()
    if connect_error is not None:
        ctx.__aenter__ = AsyncMock(side_effect=connect_error)
    else:
        ctx.__aenter__ = AsyncMock(return_value=conn)
    ctx.__aexit__ = AsyncMock(return_value=False)

    engine = MagicMock()
    engine.connect.return_value = ctx
    return engine


def _no_redis_settings(*, db_readiness_timeout_seconds: float = 8.0) -> SimpleNamespace:
    return SimpleNamespace(
        api_v1_prefix="/api/v1",
        project_name="Dayform",
        version="0.1.0",
        redis_url=None,
        db_readiness_timeout_seconds=db_readiness_timeout_seconds,
    )


@pytest.mark.asyncio
async def test_health_returns_ok(client: AsyncClient) -> None:
    settings = get_settings()

    response = await client.get(f"{settings.api_v1_prefix}/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == settings.project_name
    assert body["version"] == settings.version


def test_settings_db_readiness_timeout_default_and_bounds(monkeypatch: pytest.MonkeyPatch) -> None:
    import app.api.v1.health as health_module

    monkeypatch.delenv("DB_READINESS_TIMEOUT_SECONDS", raising=False)
    assert not hasattr(health_module, "DB_READINESS_TIMEOUT_SECONDS")

    default_settings = Settings(secret_key="unit-test-secret", _env_file=None)
    assert default_settings.db_readiness_timeout_seconds == 8.0

    min_settings = Settings(
        secret_key="unit-test-secret",
        db_readiness_timeout_seconds=1.0,
        _env_file=None,
    )
    max_settings = Settings(
        secret_key="unit-test-secret",
        db_readiness_timeout_seconds=30.0,
        _env_file=None,
    )
    assert min_settings.db_readiness_timeout_seconds == 1.0
    assert max_settings.db_readiness_timeout_seconds == 30.0

    monkeypatch.setenv("DB_READINESS_TIMEOUT_SECONDS", "12.5")
    env_settings = Settings(secret_key="unit-test-secret", _env_file=None)
    assert env_settings.db_readiness_timeout_seconds == 12.5
    monkeypatch.delenv("DB_READINESS_TIMEOUT_SECONDS", raising=False)

    for invalid_timeout in (0.99, 0.0, -5.0, 30.01, 60.0, float("nan"), float("inf"), True, False):
        with pytest.raises(ValidationError):
            Settings(
                secret_key="unit-test-secret",
                db_readiness_timeout_seconds=invalid_timeout,  # type: ignore[arg-type]
                _env_file=None,
            )


@pytest.mark.asyncio
async def test_readiness_omits_redundant_select_1_and_handles_table_vs_connection_errors(
    app: FastAPI, client: AsyncClient
) -> None:
    app.dependency_overrides[get_settings] = _no_redis_settings
    expected = sorted(get_expected_alembic_heads())
    fake_engine = _make_fake_engine(applied_revisions=expected)

    try:
        with patch("app.api.v1.health.get_engine", return_value=fake_engine):
            response = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    conn = fake_engine.connect.return_value.__aenter__.return_value
    executed_sql = [str(call.args[0]).strip() for call in conn.execute.await_args_list]
    assert executed_sql == ["SELECT version_num FROM alembic_version"]
    assert all("SELECT 1" not in sql.upper() for sql in executed_sql)

    # SQLAlchemy ProgrammingError (e.g. UndefinedTableError) maps to connected + unmigrated (503).
    app.dependency_overrides[get_settings] = _no_redis_settings
    prog_err_engine = _make_fake_engine()
    prog_err_engine.connect.return_value.__aenter__.return_value.execute = AsyncMock(
        side_effect=ProgrammingError(
            "SELECT version_num FROM alembic_version",
            {},
            Exception('relation "alembic_version" does not exist'),
        )
    )
    try:
        with patch("app.api.v1.health.get_engine", return_value=prog_err_engine):
            prog_resp = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert prog_resp.status_code == 503
    assert prog_resp.json()["database"] == "connected"
    assert prog_resp.json()["alembic_head"] == "unmigrated"

    # Query-time connection drop (OperationalError / ConnectionResetError) must NOT masquerade as unmigrated.
    app.dependency_overrides[get_settings] = _no_redis_settings
    secret = "DroppedConnSecret99!"
    conn_drop_engine = _make_fake_engine()
    conn_drop_engine.connect.return_value.__aenter__.return_value.execute = AsyncMock(
        side_effect=OperationalError(
            "SELECT version_num FROM alembic_version",
            {},
            Exception(f"server closed connection postgresql://u:{secret}@ep-db.neon.tech/dayform"),
        )
    )
    try:
        with patch("app.api.v1.health.get_engine", return_value=conn_drop_engine):
            drop_resp = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert drop_resp.status_code == 503
    assert drop_resp.json()["database"] == "error: OperationalError"
    assert drop_resp.json()["alembic_head"] is None
    assert secret not in drop_resp.text


@pytest.mark.asyncio
async def test_readiness_completes_within_timeout_and_releases_connection(
    app: FastAPI, client: AsyncClient
) -> None:
    app.dependency_overrides[get_settings] = lambda: _no_redis_settings(db_readiness_timeout_seconds=1.0)
    fake_engine = _make_fake_engine(applied_revisions=sorted(get_expected_alembic_heads()))
    orig_execute = fake_engine.connect.return_value.__aenter__.return_value.execute

    async def fast_execute(stmt, *args, **kwargs):
        await asyncio.sleep(0.01)
        return await orig_execute(stmt, *args, **kwargs)

    fake_engine.connect.return_value.__aenter__.return_value.execute = AsyncMock(side_effect=fast_execute)
    try:
        with patch("app.api.v1.health.get_engine", return_value=fake_engine):
            response = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    fake_engine.connect.return_value.__aexit__.assert_awaited_once()


@pytest.mark.asyncio
async def test_readiness_returns_503_when_db_query_exceeds_timeout_and_closes_connection(
    app: FastAPI, client: AsyncClient
) -> None:
    app.dependency_overrides[get_settings] = lambda: _no_redis_settings(db_readiness_timeout_seconds=0.05)
    fake_engine = _make_fake_engine(applied_revisions=sorted(get_expected_alembic_heads()))

    async def slow_execute(*args, **kwargs):
        await asyncio.sleep(1.0)
        return MagicMock()

    fake_engine.connect.return_value.__aenter__.return_value.execute = AsyncMock(side_effect=slow_execute)
    try:
        with patch("app.api.v1.health.get_engine", return_value=fake_engine):
            response = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    assert response.json()["status"] == "degraded"
    assert response.json()["database"] == "error: TimeoutError"
    assert response.json()["alembic_head"] is None
    fake_engine.connect.return_value.__aexit__.assert_awaited_once()


@pytest.mark.asyncio
async def test_readiness_returns_503_when_db_connect_exceeds_timeout(
    app: FastAPI, client: AsyncClient
) -> None:
    app.dependency_overrides[get_settings] = lambda: _no_redis_settings(db_readiness_timeout_seconds=0.05)
    fake_engine = _make_fake_engine(applied_revisions=sorted(get_expected_alembic_heads()))

    async def slow_connect():
        await asyncio.sleep(1.0)
        return MagicMock()

    fake_engine.connect.return_value.__aenter__ = AsyncMock(side_effect=slow_connect)
    try:
        with patch("app.api.v1.health.get_engine", return_value=fake_engine):
            response = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    assert response.json()["status"] == "degraded"
    assert response.json()["database"] == "error: TimeoutError"
    assert response.json()["alembic_head"] is None


@pytest.mark.asyncio
async def test_check_database_readiness_cancellation_releases_connection() -> None:
    started = asyncio.Event()
    fake_engine = _make_fake_engine()

    async def slow_version_query(stmt, *args, **kwargs):
        if "alembic_version" in str(stmt):
            started.set()
            await asyncio.sleep(5.0)
        return MagicMock()

    fake_engine.connect.return_value.__aenter__.return_value.execute = AsyncMock(side_effect=slow_version_query)

    with patch("app.api.v1.health.get_engine", return_value=fake_engine):
        task = asyncio.create_task(_check_database_readiness())
        await started.wait()
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task

    fake_engine.connect.return_value.__aexit__.assert_awaited_once()


@pytest.mark.asyncio
async def test_health_liveness_stays_200_even_when_db_and_redis_fail(
    app: FastAPI, client: AsyncClient
) -> None:
    failing_engine = _make_fake_engine(connect_error=ConnectionRefusedError("db down"))
    with patch("app.api.v1.health.get_engine", return_value=failing_engine):
        response = await client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    failing_engine.connect.assert_not_called()


@pytest.mark.asyncio
async def test_api_v1_root_returns_ok(client: AsyncClient) -> None:
    settings = get_settings()

    response = await client.get(settings.api_v1_prefix)

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == settings.project_name
    assert body["version"] == settings.version


def test_get_expected_alembic_heads_reads_script_directory() -> None:
    get_expected_alembic_heads.cache_clear()
    heads = get_expected_alembic_heads()
    assert heads == frozenset({"8e5f2a1b9c3d"})


@pytest.mark.asyncio
async def test_readiness_returns_200_at_exact_expected_head_and_optional_redis(
    app: FastAPI, client: AsyncClient
) -> None:
    expected = sorted(get_expected_alembic_heads())
    app.dependency_overrides[get_settings] = _no_redis_settings
    fake_engine = _make_fake_engine(applied_revisions=expected)
    try:
        with patch("app.api.v1.health.get_engine", return_value=fake_engine):
            response = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "Dayform",
        "version": "0.1.0",
        "database": "connected",
        "alembic_head": ", ".join(expected),
        "redis": "not_configured",
    }


@pytest.mark.asyncio
async def test_readiness_returns_503_when_db_behind_head(
    app: FastAPI, client: AsyncClient
) -> None:
    app.dependency_overrides[get_settings] = _no_redis_settings
    fake_engine = _make_fake_engine(applied_revisions=("7c4d1a9e2b60",))
    try:
        with patch("app.api.v1.health.get_engine", return_value=fake_engine):
            response = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    assert response.json()["status"] == "degraded"
    assert response.json()["database"] == "connected"
    assert response.json()["alembic_head"] == "7c4d1a9e2b60"


@pytest.mark.asyncio
async def test_readiness_returns_503_for_unknown_revision(
    app: FastAPI, client: AsyncClient
) -> None:
    app.dependency_overrides[get_settings] = _no_redis_settings
    fake_engine = _make_fake_engine(applied_revisions=("deadbeef1234",))
    try:
        with patch("app.api.v1.health.get_engine", return_value=fake_engine):
            response = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    assert response.json()["status"] == "degraded"
    assert response.json()["database"] == "connected"
    assert response.json()["alembic_head"] == "deadbeef1234"


@pytest.mark.asyncio
async def test_readiness_returns_503_for_missing_or_empty_migration_table(
    app: FastAPI, client: AsyncClient
) -> None:
    app.dependency_overrides[get_settings] = _no_redis_settings
    try:
        missing_engine = _make_fake_engine(missing_alembic_table=True)
        with patch("app.api.v1.health.get_engine", return_value=missing_engine):
            res_missing = await client.get("/api/v1/health/ready")
        assert res_missing.status_code == 503
        assert res_missing.json()["status"] == "degraded"
        assert res_missing.json()["database"] == "connected"
        assert res_missing.json()["alembic_head"] == "unmigrated"

        empty_engine = _make_fake_engine(applied_revisions=())
        with patch("app.api.v1.health.get_engine", return_value=empty_engine):
            res_empty = await client.get("/api/v1/health/ready")
        assert res_empty.status_code == 503
        assert res_empty.json()["status"] == "degraded"
        assert res_empty.json()["database"] == "connected"
        assert res_empty.json()["alembic_head"] is None
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_readiness_handles_multiple_expected_alembic_heads(
    app: FastAPI, client: AsyncClient
) -> None:
    app.dependency_overrides[get_settings] = _no_redis_settings
    expected_multi = frozenset({"head_alpha_111", "head_beta_222"})
    try:
        matching_engine = _make_fake_engine(applied_revisions=("head_beta_222", "head_alpha_111"))
        with (
            patch("app.api.v1.health.get_expected_alembic_heads", return_value=expected_multi),
            patch("app.api.v1.health.get_engine", return_value=matching_engine),
        ):
            res_match = await client.get("/api/v1/health/ready")
        assert res_match.status_code == 200
        assert res_match.json()["status"] == "ok"
        assert res_match.json()["alembic_head"] == "head_alpha_111, head_beta_222"

        partial_engine = _make_fake_engine(applied_revisions=("head_alpha_111",))
        with (
            patch("app.api.v1.health.get_expected_alembic_heads", return_value=expected_multi),
            patch("app.api.v1.health.get_engine", return_value=partial_engine),
        ):
            res_partial = await client.get("/api/v1/health/ready")
        assert res_partial.status_code == 503
        assert res_partial.json()["status"] == "degraded"
        assert res_partial.json()["alembic_head"] == "head_alpha_111"
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_readiness_returns_503_on_db_failure_without_leaking_credentials(
    app: FastAPI, client: AsyncClient
) -> None:
    app.dependency_overrides[get_settings] = _no_redis_settings
    secret = "SuperSecretNeonPass99!"
    failing_engine = _make_fake_engine(
        connect_error=ConnectionRefusedError(f"postgresql://user:{secret}@ep-db.neon.tech/neondb")
    )
    try:
        with patch("app.api.v1.health.get_engine", return_value=failing_engine):
            response = await client.get("/api/v1/health/ready")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "degraded"
    assert body["database"] == "error: ConnectionRefusedError"
    assert body["alembic_head"] is None
    assert secret not in response.text
    assert "ep-db.neon.tech" not in response.text


@pytest.mark.asyncio
async def test_readiness_handles_configured_redis_success_and_failure(
    app: FastAPI, client: AsyncClient
) -> None:
    fake_settings = SimpleNamespace(
        api_v1_prefix="/api/v1",
        project_name="Dayform",
        version="0.1.0",
        redis_url="redis://localhost:6379/0",
        db_readiness_timeout_seconds=8.0,
    )
    app.dependency_overrides[get_settings] = lambda: fake_settings
    fake_engine = _make_fake_engine(applied_revisions=sorted(get_expected_alembic_heads()))
    fake_pool = MagicMock()

    healthy_redis = MagicMock()
    healthy_redis.ping = AsyncMock(return_value=True)
    healthy_redis.aclose = AsyncMock()

    broken_redis = MagicMock()
    broken_redis.ping = AsyncMock(side_effect=ConnectionError("redis://:secret@host unreachable"))
    broken_redis.aclose = AsyncMock()

    try:
        with (
            patch("app.api.v1.health.get_engine", return_value=fake_engine),
            patch("app.api.v1.health.get_redis_pool", return_value=fake_pool),
            patch("app.api.v1.health.redis.Redis", return_value=healthy_redis),
        ):
            res_ok = await client.get("/api/v1/health/ready")
        assert res_ok.status_code == 200
        assert res_ok.json()["redis"] == "connected"
        healthy_redis.aclose.assert_awaited_once()

        with (
            patch("app.api.v1.health.get_engine", return_value=fake_engine),
            patch("app.api.v1.health.get_redis_pool", return_value=fake_pool),
            patch("app.api.v1.health.redis.Redis", return_value=broken_redis),
        ):
            res_err = await client.get("/api/v1/health/ready")
        assert res_err.status_code == 503
        assert res_err.json()["status"] == "degraded"
        assert res_err.json()["redis"] == "error: ConnectionError"
        assert "secret" not in res_err.text
        broken_redis.aclose.assert_awaited_once()
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_optional_redis_pool_helpers_handle_unset_url() -> None:
    fake_settings = SimpleNamespace(redis_url=None)
    get_redis_pool.cache_clear()
    try:
        with patch("app.infrastructure.cache.redis.get_settings", return_value=fake_settings):
            assert get_redis_pool() is None
            await dispose_redis_pool()
            gen = get_redis_client()
            with pytest.raises(RuntimeError, match="Redis is not configured"):
                await gen.__anext__()
    finally:
        get_redis_pool.cache_clear()


def test_settings_optional_redis_and_cors_regex_normalization(monkeypatch: pytest.MonkeyPatch) -> None:
    from app.core.config import Settings

    monkeypatch.delenv("REDIS_URL", raising=False)
    monkeypatch.delenv("BACKEND_CORS_ORIGIN_REGEX", raising=False)

    s_default = Settings(secret_key="unit-test-secret", _env_file=None)
    assert s_default.redis_url is None
    assert s_default.backend_cors_origin_regex is None

    s_blank = Settings(
        secret_key="unit-test-secret",
        redis_url="   ",
        backend_cors_origin_regex="  ",
        _env_file=None,
    )
    assert s_blank.redis_url is None
    assert s_blank.backend_cors_origin_regex is None

    s_custom = Settings(
        secret_key="unit-test-secret",
        redis_url=" redis://localhost:6379/0 ",
        backend_cors_origin_regex=r" ^https://[a-z0-9-]+--dayform\.netlify\.app$ ",
        _env_file=None,
    )
    assert s_custom.redis_url == "redis://localhost:6379/0"
    assert s_custom.backend_cors_origin_regex == r"^https://[a-z0-9-]+--dayform\.netlify\.app$"


@pytest.mark.asyncio
async def test_cors_origin_regex_allows_netlify_preview_origins() -> None:
    from app.core.config import Settings
    from app.main import create_app

    custom_settings = Settings(
        secret_key="unit-test-secret",
        backend_cors_origins=["https://dayform.netlify.app"],
        backend_cors_origin_regex=r"^https://[a-z0-9-]+--dayform\.netlify\.app$",
        _env_file=None,
    )
    with patch("app.main.settings", custom_settings):
        cors_app = create_app()

    from httpx import ASGITransport, AsyncClient

    async with AsyncClient(transport=ASGITransport(app=cors_app), base_url="http://testserver") as ac:
        preflight = await ac.options(
            "/api/v1/health",
            headers={
                "Origin": "https://deploy-preview-42--dayform.netlify.app",
                "Access-Control-Request-Method": "GET",
            },
        )
        disallowed = await ac.options(
            "/api/v1/health",
            headers={
                "Origin": "https://evil-site.netlify.app",
                "Access-Control-Request-Method": "GET",
            },
        )
    assert preflight.status_code == 200
    assert (
        preflight.headers.get("access-control-allow-origin")
        == "https://deploy-preview-42--dayform.netlify.app"
    )
    assert disallowed.headers.get("access-control-allow-origin") is None


@pytest.mark.asyncio
async def test_public_migration_endpoint_is_removed(app: FastAPI, client: AsyncClient) -> None:
    import app.api.v1.health as health_module

    response = await client.post("/api/v1/health/migrate")

    assert response.status_code == 404
    assert not any(
        getattr(route, "path", "").endswith("/health/migrate") for route in app.routes
    )
    assert not hasattr(health_module, "MigrateResponse")
    assert not hasattr(health_module, "trigger_migration")
