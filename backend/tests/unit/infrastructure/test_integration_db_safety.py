"""Unit regression tests for integration-test database isolation and migration safety.

Zero real PostgreSQL/Neon connections are opened in this module; all fixture
and subprocess checks run strictly in-memory with engine creation mocked out.
"""

from __future__ import annotations

import asyncio
from pathlib import Path
from typing import Annotated
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from _pytest.outcomes import Skipped
from fastapi import Depends
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

import app.infrastructure.db.session as db_session_module
from app.api.deps import get_db_session
from app.main import create_app
from tests.integration.conftest import (
    _integration_database_schema,
    _setup_session_schema,
    _teardown_session_schema,
    _validated_integration_settings,
    db_connection,
    db_engine,
    db_session,
)
from tests.integration.db_safety import (
    IntegrationDatabaseConfig,
    IntegrationDatabaseSafetyError,
    assert_local_disposable_migration_url,
    assert_safe_for_destructive_schema_ops,
    isolated_integration_database_runtime,
    resolve_integration_database_config,
    resolve_local_migration_test_database_config,
)
from tests.integration.test_migrations import _admin_dsn, _run_alembic, migration_test_database_url

_SECRET = "UltraS3cretPw!99"
_PROD_POOL = (
    f"postgresql://dayform_owner:{_SECRET}"
    "@ep-winter-poetry-bf8n8w98-pooler.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
)
_PROD_DIRECT = (
    f"postgresql://dayform_owner:{_SECRET}"
    "@ep-winter-poetry-bf8n8w98.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
)
_TEST_POOL = (
    f"postgresql://dayform_owner:{_SECRET}"
    "@ep-falling-scene-bf0mh998-pooler.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
)
_TEST_DIRECT = (
    f"postgresql://dayform_owner:{_SECRET}"
    "@ep-falling-scene-bf0mh998.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
)


class TestIntegrationDatabaseSelectionAndIsolation:
    def test_accepts_valid_integration_test_neon_endpoint_while_prod_vars_present(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "DATABASE_URL": _PROD_POOL,
            "DIRECT_DATABASE_URL": _PROD_DIRECT,
            "TEST_DATABASE_URL": _TEST_POOL,
            "TEST_DIRECT_DATABASE_URL": _TEST_DIRECT,
        }
        cfg = resolve_integration_database_config(env)
        assert cfg.is_neon is True
        assert cfg.is_local is False
        assert cfg.endpoint_id == "ep-falling-scene-bf0mh998"
        assert cfg.database_name == "dayform"
        assert "ep-falling-scene-bf0mh998-pooler" in cfg.runtime_url
        assert "ep-falling-scene-bf0mh998." in cfg.direct_url
        assert "ep-winter-poetry-bf8n8w98" not in cfg.runtime_url
        assert "ep-winter-poetry-bf8n8w98" not in cfg.direct_url

    def test_rejects_production_pooled_combined_with_test_direct(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "TEST_DATABASE_URL": _PROD_POOL,
            "TEST_DIRECT_DATABASE_URL": _TEST_DIRECT,
        }
        with pytest.raises(IntegrationDatabaseSafetyError, match="production Neon endpoint") as exc_info:
            resolve_integration_database_config(env)
        assert _SECRET not in str(exc_info.value)
        assert "postgresql://" not in str(exc_info.value)

    def test_rejects_test_pooled_combined_with_production_direct(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "TEST_DATABASE_URL": _TEST_POOL,
            "TEST_DIRECT_DATABASE_URL": _PROD_DIRECT,
        }
        with pytest.raises(IntegrationDatabaseSafetyError, match="same Neon endpoint") as exc_info:
            resolve_integration_database_config(env)
        assert _SECRET not in str(exc_info.value)

    def test_rejects_production_direct_url_as_test_database_url(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "TEST_DATABASE_URL": _PROD_DIRECT,
        }
        with pytest.raises(IntegrationDatabaseSafetyError, match="production Neon endpoint") as exc_info:
            resolve_integration_database_config(env)
        assert _SECRET not in str(exc_info.value)

    def test_rejects_dynamic_production_collision_even_for_unknown_endpoint(self) -> None:
        other_prod_pool = (
            f"postgresql://dayform_owner:{_SECRET}"
            "@ep-custom-prod-999999-pooler.us-east-1.aws.neon.tech/dayform?sslmode=require"
        )
        other_prod_direct = (
            f"postgresql://dayform_owner:{_SECRET}"
            "@ep-custom-prod-999999.us-east-1.aws.neon.tech/dayform?sslmode=require"
        )
        env = {
            "ENVIRONMENT": "testing",
            "DATABASE_URL": other_prod_pool,
            "TEST_DATABASE_URL": other_prod_direct,
        }
        with pytest.raises(
            IntegrationDatabaseSafetyError,
            match=r"matches .*DATABASE_URL or DIRECT_DATABASE_URL",
        ) as exc_info:
            resolve_integration_database_config(env)
        assert _SECRET not in str(exc_info.value)

    def test_missing_test_database_url_cannot_silently_fall_back_to_production(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "DATABASE_URL": _PROD_POOL,
            "DIRECT_DATABASE_URL": _PROD_DIRECT,
        }
        with pytest.raises(IntegrationDatabaseSafetyError, match="refusing to fall back to non-local") as exc:
            resolve_integration_database_config(env)
        assert _SECRET not in str(exc.value)

    def test_missing_test_database_url_refuses_local_non_test_database(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "DATABASE_URL": f"postgresql+asyncpg://dayform:{_SECRET}@localhost:5432/dayform",
        }
        with pytest.raises(IntegrationDatabaseSafetyError, match="local non-test database") as exc:
            resolve_integration_database_config(env)
        assert _SECRET not in str(exc.value)

    def test_rejects_test_direct_database_url_without_test_database_url(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "DATABASE_URL": "postgresql+asyncpg://dayform:dayform@postgres:5432/dayform_test",
            "TEST_DIRECT_DATABASE_URL": _TEST_DIRECT,
        }
        with pytest.raises(
            IntegrationDatabaseSafetyError, match="TEST_DIRECT_DATABASE_URL is set without TEST_DATABASE_URL"
        ):
            resolve_integration_database_config(env)

    @pytest.mark.parametrize("bad_env", ["production", "development", ""])
    def test_requires_recognized_testing_environment(self, bad_env: str) -> None:
        env = {
            "ENVIRONMENT": bad_env,
            "TEST_DATABASE_URL": _TEST_POOL,
            "TEST_DIRECT_DATABASE_URL": _TEST_DIRECT,
        }
        with pytest.raises(IntegrationDatabaseSafetyError, match="ENVIRONMENT='testing'"):
            resolve_integration_database_config(env)

    def test_preserves_local_docker_test_configuration_and_ignores_neon_direct(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "DATABASE_URL": "postgresql+asyncpg://dayform:dayform@postgres:5432/dayform_test",
            "DIRECT_DATABASE_URL": _PROD_DIRECT,
        }
        cfg = resolve_integration_database_config(env)
        assert cfg.is_local is True
        assert cfg.is_neon is False
        assert cfg.hostname == "postgres"
        assert cfg.database_name == "dayform_test"
        assert cfg.direct_url == "postgresql+asyncpg://dayform:dayform@postgres:5432/dayform_test"


class TestIntegrationConftestAndDropAllGuards:
    def test_validated_integration_settings_selects_test_urls_and_ignores_prod(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.core.config import get_settings

        get_settings.cache_clear()
        monkeypatch.setenv("ENVIRONMENT", "testing")
        monkeypatch.setenv("SECRET_KEY", "unit-test-secret")
        monkeypatch.setenv("DATABASE_URL", _PROD_POOL)
        monkeypatch.setenv("DIRECT_DATABASE_URL", _PROD_DIRECT)
        monkeypatch.setenv("TEST_DATABASE_URL", _TEST_POOL)
        monkeypatch.setenv("TEST_DIRECT_DATABASE_URL", _TEST_DIRECT)
        try:
            isolated_settings, db_cfg = _validated_integration_settings()
            assert "ep-falling-scene-bf0mh998-pooler" in isolated_settings.database_url
            assert "ep-falling-scene-bf0mh998." in (isolated_settings.direct_database_url or "")
            assert "ep-winter-poetry-bf8n8w98" not in isolated_settings.database_url
            assert "ep-winter-poetry-bf8n8w98" not in (isolated_settings.direct_database_url or "")
            assert db_cfg.endpoint_id == "ep-falling-scene-bf0mh998"
        finally:
            get_settings.cache_clear()

    @pytest.mark.asyncio
    async def test_fixtures_reject_production_endpoint_before_creating_engine(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.core.config import get_settings

        get_settings.cache_clear()
        monkeypatch.setenv("ENVIRONMENT", "testing")
        monkeypatch.setenv("SECRET_KEY", "unit-test-secret")
        monkeypatch.setenv("DATABASE_URL", _PROD_POOL)
        monkeypatch.delenv("TEST_DATABASE_URL", raising=False)
        monkeypatch.delenv("TEST_DIRECT_DATABASE_URL", raising=False)
        try:
            with patch("tests.integration.conftest.create_db_engine") as mock_create:
                with pytest.raises(IntegrationDatabaseSafetyError):
                    gen_schema = _integration_database_schema.__wrapped__(None)
                    next(gen_schema)
                mock_create.assert_not_called()

                with pytest.raises(IntegrationDatabaseSafetyError):
                    gen_engine = db_engine.__wrapped__(None)
                    await gen_engine.__anext__()
                mock_create.assert_not_called()
        finally:
            get_settings.cache_clear()

    def test_assert_safe_for_destructive_schema_ops_blocks_tampered_config(self) -> None:
        unsafe = IntegrationDatabaseConfig(
            runtime_url=f"postgresql+asyncpg://u:{_SECRET}@ep-winter-poetry-bf8n8w98-pooler.c-5.us-west-2.aws.neon.tech/dayform?ssl=require",
            direct_url=f"postgresql+asyncpg://u:{_SECRET}@ep-winter-poetry-bf8n8w98.c-5.us-west-2.aws.neon.tech/dayform?ssl=require",
            hostname="ep-winter-poetry-bf8n8w98-pooler.c-5.us-west-2.aws.neon.tech",
            database_name="dayform",
            is_neon=True,
            is_local=False,
            endpoint_id="ep-winter-poetry-bf8n8w98",
            environment="testing",
        )
        with pytest.raises(IntegrationDatabaseSafetyError, match="production Neon endpoint"):
            assert_safe_for_destructive_schema_ops(unsafe)


class TestMigrationIntegrationSafetyGuards:
    def test_skips_explicitly_on_valid_neon_integration_test_branch(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "DATABASE_URL": _PROD_POOL,
            "DIRECT_DATABASE_URL": _PROD_DIRECT,
            "TEST_DATABASE_URL": _TEST_POOL,
            "TEST_DIRECT_DATABASE_URL": _TEST_DIRECT,
        }
        cfg, skip_reason = resolve_local_migration_test_database_config(env)
        assert cfg is None
        assert skip_reason is not None
        assert "ep-falling-scene-bf0mh998" in skip_reason
        assert "Skipping destructive CREATE/DROP DATABASE" in skip_reason

    def test_rejects_production_neon_and_missing_test_url_for_migration_tests(self) -> None:
        with pytest.raises(IntegrationDatabaseSafetyError):
            resolve_local_migration_test_database_config(
                {"ENVIRONMENT": "testing", "DATABASE_URL": _PROD_POOL}
            )
        with pytest.raises(IntegrationDatabaseSafetyError):
            resolve_local_migration_test_database_config(
                {"ENVIRONMENT": "testing", "TEST_DATABASE_URL": _PROD_POOL}
            )

    def test_permits_local_disposable_postgres_for_migration_tests(self) -> None:
        env = {
            "ENVIRONMENT": "testing",
            "DATABASE_URL": "postgresql+asyncpg://dayform:dayform@postgres:5432/dayform_test",
            "DIRECT_DATABASE_URL": _PROD_DIRECT,
        }
        cfg, skip_reason = resolve_local_migration_test_database_config(env)
        assert skip_reason is None
        assert cfg is not None
        assert cfg.is_local is True

    def test_run_alembic_clears_inherited_direct_database_url(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        monkeypatch.setenv("DIRECT_DATABASE_URL", _PROD_DIRECT)
        monkeypatch.setenv("DATABASE_URL", _PROD_POOL)
        fake_proc = MagicMock(returncode=0, stdout="ok", stderr="")
        with patch("tests.integration.test_migrations.subprocess.run", return_value=fake_proc) as mock_run:
            _run_alembic(
                "upgrade",
                "head",
                database_url="postgresql+asyncpg://dayform:dayform@localhost:5432/careeros_alembic_migration_test",
            )
        called_env = mock_run.call_args.kwargs["env"]
        assert called_env["ENVIRONMENT"] == "testing"
        assert (
            called_env["DATABASE_URL"]
            == "postgresql+asyncpg://dayform:dayform@localhost:5432/careeros_alembic_migration_test"
        )
        assert called_env["DIRECT_DATABASE_URL"] == ""
        assert called_env["TEST_DATABASE_URL"] == ""
        assert called_env["TEST_DIRECT_DATABASE_URL"] == ""
        assert called_env["RUN_MIGRATIONS_ON_STARTUP"] == "0"

    @pytest.mark.asyncio
    async def test_migration_fixture_skips_neon_test_and_blocks_prod_before_connecting(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.core.config import get_settings

        get_settings.cache_clear()
        monkeypatch.setenv("ENVIRONMENT", "testing")
        monkeypatch.setenv("SECRET_KEY", "unit-test-secret")
        monkeypatch.setenv("DATABASE_URL", _PROD_POOL)
        monkeypatch.setenv("DIRECT_DATABASE_URL", _PROD_DIRECT)
        monkeypatch.setenv("TEST_DATABASE_URL", _TEST_POOL)
        monkeypatch.setenv("TEST_DIRECT_DATABASE_URL", _TEST_DIRECT)

        try:
            with patch("tests.integration.test_migrations.asyncpg.connect", new=AsyncMock()) as mock_connect:
                gen = migration_test_database_url.__wrapped__()
                with pytest.raises(Skipped, match="ep-falling-scene-bf0mh998"):
                    await gen.__anext__()
                mock_connect.assert_not_called()

                monkeypatch.setenv("TEST_DATABASE_URL", _PROD_POOL)
                monkeypatch.setenv("TEST_DIRECT_DATABASE_URL", _PROD_DIRECT)
                gen_prod = migration_test_database_url.__wrapped__()
                with pytest.raises(IntegrationDatabaseSafetyError, match="production Neon endpoint"):
                    await gen_prod.__anext__()
                mock_connect.assert_not_called()
        finally:
            get_settings.cache_clear()

    def test_direct_calls_to_migration_helpers_reject_neon_and_non_test_local_dbs(self) -> None:
        with patch("tests.integration.test_migrations.subprocess.run") as mock_run:
            for bad_url in (
                _PROD_POOL,
                _TEST_DIRECT,
                f"postgresql://dayform:{_SECRET}@localhost:5432/dayform",
            ):
                with pytest.raises(IntegrationDatabaseSafetyError):
                    _admin_dsn(bad_url)
                with pytest.raises(IntegrationDatabaseSafetyError):
                    _run_alembic("upgrade", "head", database_url=bad_url)
                with pytest.raises(IntegrationDatabaseSafetyError):
                    assert_local_disposable_migration_url(bad_url)
            mock_run.assert_not_called()


class _FakeBeginCtx:
    def __init__(self, engine: _FakeLifecycleEngine) -> None:
        self._engine = engine

    async def __aenter__(self) -> _FakeBeginCtx:
        return self

    async def __aexit__(self, exc_type: object, exc: object, tb: object) -> bool:
        return False

    async def run_sync(self, fn: object) -> None:
        name = getattr(fn, "__name__", str(fn))
        if "create_all" in name:
            self._engine.create_calls += 1
            if self._engine.create_error is not None:
                raise self._engine.create_error
        elif "drop_all" in name:
            self._engine.drop_calls += 1
            if self._engine.drop_error is not None:
                raise self._engine.drop_error


class _FakeTransaction:
    def __init__(self, *, rollback_error: BaseException | None = None) -> None:
        self.is_active = True
        self._rollback_error = rollback_error
        self.rollback = AsyncMock(side_effect=self._do_rollback)

    async def _do_rollback(self) -> None:
        self.is_active = False
        if self._rollback_error is not None:
            raise self._rollback_error


class _FakeConnection:
    def __init__(
        self,
        *,
        begin_error: BaseException | None = None,
        rollback_error: BaseException | None = None,
        close_error: BaseException | None = None,
    ) -> None:
        self.tx = _FakeTransaction(rollback_error=rollback_error)
        self._begin_error = begin_error
        self._close_error = close_error
        self.begin_calls = 0
        self.close_calls = 0

    async def begin(self) -> _FakeTransaction:
        self.begin_calls += 1
        if self._begin_error is not None:
            raise self._begin_error
        return self.tx

    async def close(self) -> None:
        self.close_calls += 1
        if self._close_error is not None:
            raise self._close_error


class _FakeConnectCtx:
    def __init__(self, conn: _FakeConnection) -> None:
        self._conn = conn

    def __await__(self) -> object:
        async def _return() -> _FakeConnection:
            return self._conn

        return _return().__await__()

    async def __aenter__(self) -> _FakeConnection:
        return self._conn

    async def __aexit__(self, exc_type: object, exc: object, tb: object) -> bool:
        return False


class _FakeLifecycleEngine:
    def __init__(
        self,
        *,
        create_error: BaseException | None = None,
        drop_error: BaseException | None = None,
        dispose_error: BaseException | None = None,
        begin_error: BaseException | None = None,
        rollback_error: BaseException | None = None,
        close_error: BaseException | None = None,
    ) -> None:
        self.create_error = create_error
        self.drop_error = drop_error
        self.dispose_error = dispose_error
        self._conn = _FakeConnection(
            begin_error=begin_error,
            rollback_error=rollback_error,
            close_error=close_error,
        )
        self.connections: list[_FakeConnection] = [self._conn]
        self.create_calls = 0
        self.drop_calls = 0
        self.dispose_calls = 0

    def begin(self) -> _FakeBeginCtx:
        return _FakeBeginCtx(self)

    def connect(self) -> _FakeConnectCtx:
        return _FakeConnectCtx(self._conn)

    async def dispose(self) -> None:
        self.dispose_calls += 1
        if self.dispose_error is not None:
            raise self.dispose_error


class TestProcessGlobalIsolationAndDotenvDetection:
    def test_dotenv_production_endpoint_is_blocked_even_when_env_vars_absent(
        self, tmp_path: Path
    ) -> None:
        rotated_prod_ep = "ep-rotated-prod-777777"
        dotenv_file = tmp_path / ".env"
        dotenv_file.write_text(
            "\n".join(
                [
                    "ENVIRONMENT=production",
                    f"DATABASE_URL=postgresql://dayform_owner:{_SECRET}@{rotated_prod_ep}-pooler.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require",
                    f"DIRECT_DATABASE_URL=postgresql://dayform_owner:{_SECRET}@{rotated_prod_ep}.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require",
                ]
            ),
            encoding="utf-8",
        )
        env_targeting_prod = {
            "ENVIRONMENT": "testing",
            "TEST_DATABASE_URL": f"postgresql://dayform_owner:{_SECRET}@{rotated_prod_ep}-pooler.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require",
        }
        with pytest.raises(IntegrationDatabaseSafetyError, match="DATABASE_URL or DIRECT_DATABASE_URL") as exc_info:
            resolve_integration_database_config(env_targeting_prod, dotenv_paths=[dotenv_file])
        assert _SECRET not in str(exc_info.value)

        env_targeting_prod_direct = {
            "ENVIRONMENT": "testing",
            "TEST_DATABASE_URL": _TEST_POOL,
            "TEST_DIRECT_DATABASE_URL": f"postgresql://dayform_owner:{_SECRET}@{rotated_prod_ep}.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require",
        }
        with pytest.raises(IntegrationDatabaseSafetyError) as direct_exc_info:
            resolve_integration_database_config(env_targeting_prod_direct, dotenv_paths=[dotenv_file])
        assert _SECRET not in str(direct_exc_info.value)

        env_targeting_test = {
            "ENVIRONMENT": "testing",
            "TEST_DATABASE_URL": _TEST_POOL,
            "TEST_DIRECT_DATABASE_URL": _TEST_DIRECT,
        }
        cfg = resolve_integration_database_config(env_targeting_test, dotenv_paths=[dotenv_file])
        assert cfg.endpoint_id == "ep-falling-scene-bf0mh998"

    @pytest.mark.asyncio
    async def test_isolated_runtime_overrides_cached_prod_settings_refs_and_global_engine(
        self, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
    ) -> None:
        import app.api.deps as app_deps
        import app.api.v1.health as app_health
        import app.core.config as app_config
        import app.infrastructure.db.session as db_session_mod
        import app.main as app_main

        dotenv_file = tmp_path / ".env"
        dotenv_file.write_text(
            f"DATABASE_URL={_PROD_POOL}\nDIRECT_DATABASE_URL={_PROD_DIRECT}\n",
            encoding="utf-8",
        )

        # Pre-cache production settings globally BEFORE entering isolation context.
        app_config.get_settings.cache_clear()
        db_session_mod.get_session_factory.cache_clear()
        db_session_mod.get_engine.cache_clear()
        monkeypatch.setenv("ENVIRONMENT", "production")
        monkeypatch.setenv("SECRET_KEY", "unit-test-secret")
        monkeypatch.setenv("DATABASE_URL", _PROD_POOL)
        monkeypatch.setenv("DIRECT_DATABASE_URL", _PROD_DIRECT)
        monkeypatch.delenv("TEST_DATABASE_URL", raising=False)
        monkeypatch.delenv("TEST_DIRECT_DATABASE_URL", raising=False)

        pre_cached_prod = app_config.get_settings()
        assert "ep-winter-poetry-bf8n8w98" in pre_cached_prod.database_url
        original_main_settings = app_main.settings
        app_main.settings = pre_cached_prod

        # Without TEST_DATABASE_URL, runtime isolation must refuse production before mutating state.
        with (
            pytest.raises(IntegrationDatabaseSafetyError),
            isolated_integration_database_runtime(dotenv_paths=[dotenv_file]),
        ):
            pass

        # Configure explicit integration-test URLs alongside production env.
        monkeypatch.setenv("ENVIRONMENT", "testing")
        monkeypatch.setenv("TEST_DATABASE_URL", _TEST_POOL)
        monkeypatch.setenv("TEST_DIRECT_DATABASE_URL", _TEST_DIRECT)

        fake_engine = MagicMock()
        try:
            with isolated_integration_database_runtime(dotenv_paths=[dotenv_file]) as db_cfg:
                assert db_cfg.endpoint_id == "ep-falling-scene-bf0mh998"
                assert "ep-falling-scene-bf0mh998-pooler" in app_config.get_settings().database_url
                assert "ep-falling-scene-bf0mh998-pooler" in app_deps.get_settings().database_url
                assert "ep-falling-scene-bf0mh998-pooler" in app_health.get_settings().database_url
                assert "ep-falling-scene-bf0mh998-pooler" in app_main.settings.database_url
                assert "ep-winter-poetry-bf8n8w98" not in app_main.settings.database_url

                # dispose_engine() must not create an engine when none was initialized.
                assert db_session_mod.get_engine.cache_info().currsize == 0
                await db_session_mod.dispose_engine()
                assert db_session_mod.get_engine.cache_info().currsize == 0

                with patch(
                    "app.infrastructure.db.session.create_async_engine", return_value=fake_engine
                ) as mock_async_engine:
                    engine = db_session_mod.get_engine()
                    assert engine is fake_engine
                    called_url = mock_async_engine.call_args.args[0]
                    assert "ep-falling-scene-bf0mh998-pooler" in called_url
                    assert "ep-winter-poetry-bf8n8w98" not in called_url
        finally:
            app_main.settings = original_main_settings
            db_session_mod.get_session_factory.cache_clear()
            db_session_mod.get_engine.cache_clear()
            app_config.get_settings.cache_clear()

    @pytest.mark.asyncio
    async def test_fixture_cleans_up_and_preserves_primary_exception_on_setup_and_teardown_failures(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.core.config import get_settings

        fake_session = MagicMock()
        fake_session.close = AsyncMock(side_effect=RuntimeError("session close failed"))
        fake_session_factory = MagicMock(return_value=fake_session)

        get_settings.cache_clear()
        monkeypatch.setenv("ENVIRONMENT", "testing")
        monkeypatch.setenv("SECRET_KEY", "unit-test-secret")
        monkeypatch.setenv("DATABASE_URL", _PROD_POOL)
        monkeypatch.setenv("DIRECT_DATABASE_URL", _PROD_DIRECT)
        monkeypatch.setenv("TEST_DATABASE_URL", _TEST_POOL)
        monkeypatch.setenv("TEST_DIRECT_DATABASE_URL", _TEST_DIRECT)
        original_factory = db_session_module.get_session_factory
        try:
            test_settings, db_cfg = _validated_integration_settings()

            # 1. Session schema setup failure + cleanup drop_all failure preserves primary error & disposes.
            eng_setup_fail = _FakeLifecycleEngine(
                create_error=RuntimeError("setup create_all failed"),
                drop_error=RuntimeError("cleanup drop_all failed"),
            )
            with patch("tests.integration.conftest.create_db_engine", return_value=eng_setup_fail):
                with pytest.raises(RuntimeError, match="setup create_all failed"):
                    await _setup_session_schema(test_settings, db_cfg)
                assert eng_setup_fail.create_calls == 1
                assert eng_setup_fail.drop_calls == 1
                assert eng_setup_fail.dispose_calls == 1

            # 2. Session schema teardown drop_all failure propagates AND dispose still runs.
            eng_drop_fail = _FakeLifecycleEngine(drop_error=RuntimeError("teardown drop_all failed"))
            with patch("tests.integration.conftest.create_db_engine", return_value=eng_drop_fail):
                with pytest.raises(RuntimeError, match="teardown drop_all failed"):
                    await _teardown_session_schema(test_settings, db_cfg)
                assert eng_drop_fail.drop_calls == 1
                assert eng_drop_fail.dispose_calls == 1

            # 3. db_engine: body fails + dispose fails -> body exception preserved & dispose still runs;
            #    clean exit when dispose fails -> dispose error propagates.
            eng_body_fail = _FakeLifecycleEngine(dispose_error=RuntimeError("dispose failed"))
            with patch("tests.integration.conftest.create_db_engine", return_value=eng_body_fail):
                gen_eng = db_engine.__wrapped__(db_cfg)
                await gen_eng.__anext__()
                with pytest.raises(ValueError, match="test body failed"):
                    await gen_eng.athrow(ValueError("test body failed"))
                assert eng_body_fail.dispose_calls == 1

                gen_eng_clean = db_engine.__wrapped__(db_cfg)
                await gen_eng_clean.__anext__()
                with pytest.raises(RuntimeError, match="dispose failed"):
                    await gen_eng_clean.__anext__()
                assert eng_body_fail.dispose_calls == 2

            # 4. db_connection: begin() failure closes connection and leaves get_session_factory intact.
            eng_begin_fail = _FakeLifecycleEngine(begin_error=RuntimeError("begin failed"))
            gen_begin = db_connection.__wrapped__(eng_begin_fail)
            with pytest.raises(RuntimeError, match="begin failed"):
                await gen_begin.__anext__()
            assert db_session_module.get_session_factory is original_factory
            assert eng_begin_fail._conn.close_calls == 1

            # 5. db_connection: body fails + rollback fails + close fails -> body error preserved,
            #    get_session_factory restored, rollback attempted, connection closed.
            eng_conn_fail = _FakeLifecycleEngine(
                rollback_error=RuntimeError("rollback failed"),
                close_error=RuntimeError("close failed"),
            )
            with patch("tests.integration.conftest.async_sessionmaker", return_value=fake_session_factory):
                gen_conn = db_connection.__wrapped__(eng_conn_fail)
                await gen_conn.__anext__()
                assert db_session_module.get_session_factory is not original_factory
                with pytest.raises(ValueError, match="test body failed"):
                    await gen_conn.athrow(ValueError("test body failed"))
            assert db_session_module.get_session_factory is original_factory
            eng_conn_fail._conn.tx.rollback.assert_awaited_once()
            assert eng_conn_fail._conn.close_calls == 1

            # 6. db_connection: clean exit when rollback fails -> closes connection and propagates error.
            eng_rb_fail = _FakeLifecycleEngine(rollback_error=RuntimeError("rollback failed"))
            with patch("tests.integration.conftest.async_sessionmaker", return_value=fake_session_factory):
                gen_rb = db_connection.__wrapped__(eng_rb_fail)
                await gen_rb.__anext__()
                with pytest.raises(RuntimeError, match="rollback failed"):
                    await gen_rb.__anext__()
            assert db_session_module.get_session_factory is original_factory
            assert eng_rb_fail._conn.close_calls == 1

            # 7. db_session: body failure preserves primary exception and closes session.
            with patch("tests.integration.conftest.async_sessionmaker", return_value=fake_session_factory):
                gen_sess = db_session.__wrapped__(_FakeConnection())
                await gen_sess.__anext__()
                with pytest.raises(ValueError, match="test body failed"):
                    await gen_sess.athrow(ValueError("test body failed"))
            fake_session.close.assert_awaited_once()
        finally:
            db_session_module.get_session_factory = original_factory
            get_settings.cache_clear()

    def test_isolated_runtime_fails_closed_if_global_engine_already_points_to_prod(
        self, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
    ) -> None:
        import app.core.config as app_config
        import app.infrastructure.db.session as db_session_mod

        dotenv_file = tmp_path / ".env"
        dotenv_file.write_text("", encoding="utf-8")

        app_config.get_settings.cache_clear()
        db_session_mod.get_session_factory.cache_clear()
        db_session_mod.get_engine.cache_clear()
        monkeypatch.setenv("ENVIRONMENT", "testing")
        monkeypatch.setenv("SECRET_KEY", "unit-test-secret")
        monkeypatch.setenv("DATABASE_URL", _PROD_POOL)
        monkeypatch.setenv("TEST_DATABASE_URL", _TEST_POOL)
        monkeypatch.setenv("TEST_DIRECT_DATABASE_URL", _TEST_DIRECT)

        prod_fake_engine = MagicMock()
        prod_fake_engine.url.host = "ep-winter-poetry-bf8n8w98-pooler.c-5.us-west-2.aws.neon.tech"
        try:
            with patch(
                "app.infrastructure.db.session.create_async_engine", return_value=prod_fake_engine
            ):
                _ = db_session_mod.get_engine()

            with (
                pytest.raises(
                    IntegrationDatabaseSafetyError,
                    match="already initialized against blocked production Neon endpoint",
                ),
                isolated_integration_database_runtime(dotenv_paths=[dotenv_file]),
            ):
                pass
        finally:
            db_session_mod.get_session_factory.cache_clear()
            db_session_mod.get_engine.cache_clear()
            app_config.get_settings.cache_clear()

    @pytest.mark.asyncio
    async def test_isolated_runtime_protects_fastapi_lifespan_health_ready_and_get_db_session(
        self, monkeypatch: pytest.MonkeyPatch, tmp_path: Path
    ) -> None:
        import app.core.config as app_config
        import app.infrastructure.db.session as db_session_mod
        import app.main as app_main
        from app.api.v1.health import get_expected_alembic_heads

        dotenv_file = tmp_path / ".env"
        dotenv_file.write_text(
            f"DATABASE_URL={_PROD_POOL}\nDIRECT_DATABASE_URL={_PROD_DIRECT}\n",
            encoding="utf-8",
        )

        app_config.get_settings.cache_clear()
        db_session_mod.get_session_factory.cache_clear()
        db_session_mod.get_engine.cache_clear()
        monkeypatch.setenv("ENVIRONMENT", "production")
        monkeypatch.setenv("RUN_MIGRATIONS_ON_STARTUP", "1")
        monkeypatch.setenv("SECRET_KEY", "unit-test-secret")
        monkeypatch.setenv("DATABASE_URL", _PROD_POOL)
        monkeypatch.setenv("DIRECT_DATABASE_URL", _PROD_DIRECT)
        monkeypatch.setenv("REDIS_URL", "")
        monkeypatch.setenv("TEST_DATABASE_URL", _TEST_POOL)
        monkeypatch.setenv("TEST_DIRECT_DATABASE_URL", _TEST_DIRECT)

        pre_cached_prod = app_config.get_settings()
        assert pre_cached_prod.environment is app_config.Environment.PRODUCTION
        original_main_settings = app_main.settings
        app_main.settings = pre_cached_prod
        # Test runner enables testing mode while pre-cached app.main/get_settings still hold prod config.
        monkeypatch.setenv("ENVIRONMENT", "testing")

        expected_head = next(iter(get_expected_alembic_heads()))
        fake_conn = AsyncMock()
        fake_ver_res = MagicMock()
        fake_ver_res.scalars.return_value.all.return_value = [expected_head]
        fake_conn.execute = AsyncMock(return_value=fake_ver_res)

        fake_connect_cm = MagicMock()
        fake_connect_cm.__aenter__ = AsyncMock(return_value=fake_conn)
        fake_connect_cm.__aexit__ = AsyncMock(return_value=False)

        fake_engine = MagicMock()
        fake_engine.connect.return_value = fake_connect_cm
        fake_engine.dispose = AsyncMock()

        try:
            with (
                isolated_integration_database_runtime(dotenv_paths=[dotenv_file]),
                patch("subprocess.run") as mock_subproc,
                patch(
                    "app.infrastructure.db.session.create_async_engine", return_value=fake_engine
                ) as mock_create_async_engine,
            ):
                test_app = app_main.create_app()
                async with (
                    test_app.router.lifespan_context(test_app),
                    AsyncClient(
                        transport=ASGITransport(app=test_app), base_url="http://testserver"
                    ) as client,
                ):
                    res = await client.get("/api/v1/health/ready")
                    assert res.status_code == 200
                    assert res.json()["database"] == "connected"
                    assert res.json()["alembic_head"] == expected_head

                    factory = db_session_mod.get_session_factory()
                    assert factory.kw["bind"] is fake_engine

                mock_subproc.assert_not_called()
                mock_create_async_engine.assert_called_once()
                assert "ep-falling-scene-bf0mh998-pooler" in mock_create_async_engine.call_args.args[0]
                assert "ep-winter-poetry-bf8n8w98" not in mock_create_async_engine.call_args.args[0]
                fake_engine.dispose.assert_awaited_once()
        finally:
            app_main.settings = original_main_settings
            db_session_mod.get_session_factory.cache_clear()
            db_session_mod.get_engine.cache_clear()
            app_config.get_settings.cache_clear()


class _InMemoryTxSession:
    """AsyncSession stand-in supporting ``async with session_factory() as session``."""

    def __init__(self) -> None:
        self.is_active = True
        self.commit = AsyncMock()
        self.rollback = AsyncMock()
        self.close = AsyncMock()

    async def __aenter__(self) -> _InMemoryTxSession:
        return self

    async def __aexit__(self, exc_type: object, exc: object, tb: object) -> bool:
        await self.close()
        return False


def _configure_neon_test_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENVIRONMENT", "testing")
    monkeypatch.setenv("SECRET_KEY", "unit-test-secret")
    monkeypatch.setenv("DATABASE_URL", _PROD_POOL)
    monkeypatch.setenv("DIRECT_DATABASE_URL", _PROD_DIRECT)
    monkeypatch.setenv("TEST_DATABASE_URL", _TEST_POOL)
    monkeypatch.setenv("TEST_DIRECT_DATABASE_URL", _TEST_DIRECT)
    monkeypatch.setenv("REDIS_URL", "")
    monkeypatch.setenv("RUN_MIGRATIONS_ON_STARTUP", "0")


class TestSessionSchemaAndSharedTransactionArchitecture:
    def test_schema_created_and_dropped_once_per_session_over_direct_url_only(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.core.config import get_settings

        get_settings.cache_clear()
        _configure_neon_test_env(monkeypatch)

        created_engines: list[tuple[str, _FakeLifecycleEngine]] = []
        sessionmaker_calls: list[dict[str, object]] = []
        created_sessions: list[_InMemoryTxSession] = []

        def fake_create_db_engine(settings: object) -> _FakeLifecycleEngine:
            eng = _FakeLifecycleEngine()
            created_engines.append((settings.database_url, eng))  # type: ignore[attr-defined]
            return eng

        def fake_sessionmaker(**kwargs: object) -> MagicMock:
            sessionmaker_calls.append(kwargs)

            def _spawn() -> _InMemoryTxSession:
                sess = _InMemoryTxSession()
                created_sessions.append(sess)
                return sess

            return MagicMock(side_effect=_spawn)

        async def _run_two_isolated_tests(db_cfg: IntegrationDatabaseConfig) -> None:
            for _ in range(2):
                gen_eng = db_engine.__wrapped__(db_cfg)
                eng = await gen_eng.__anext__()
                gen_conn = db_connection.__wrapped__(eng)
                conn = await gen_conn.__anext__()
                gen_sess = db_session.__wrapped__(conn)
                await gen_sess.__anext__()

                with pytest.raises(StopAsyncIteration):
                    await gen_sess.__anext__()
                with pytest.raises(StopAsyncIteration):
                    await gen_conn.__anext__()
                with pytest.raises(StopAsyncIteration):
                    await gen_eng.__anext__()

        try:
            with (
                patch("tests.integration.conftest.create_db_engine", side_effect=fake_create_db_engine),
                patch("tests.integration.conftest.async_sessionmaker", side_effect=fake_sessionmaker),
            ):
                schema_gen = _integration_database_schema.__wrapped__(None)
                db_cfg = next(schema_gen)

                # Session setup used direct Neon URL (no -pooler), created schema once, and disposed.
                assert len(created_engines) == 1
                setup_url, setup_engine = created_engines[0]
                assert "ep-falling-scene-bf0mh998." in setup_url
                assert "-pooler" not in setup_url
                assert "ep-winter-poetry-bf8n8w98" not in setup_url
                assert setup_engine.create_calls == 1
                assert setup_engine.drop_calls == 0
                assert setup_engine.dispose_calls == 1

                asyncio.run(_run_two_isolated_tests(db_cfg))

                # Two simulated tests ran zero DDL and received isolated connections/transactions.
                assert len(created_engines) == 3
                for test_url, test_eng in created_engines[1:3]:
                    assert "ep-falling-scene-bf0mh998-pooler" in test_url
                    assert "ep-winter-poetry-bf8n8w98" not in test_url
                    assert test_eng.create_calls == 0
                    assert test_eng.drop_calls == 0
                    assert test_eng.dispose_calls == 1
                    assert test_eng._conn.begin_calls == 1
                    test_eng._conn.tx.rollback.assert_awaited_once()
                    assert test_eng._conn.close_calls == 1
                assert created_engines[1][1]._conn is not created_engines[2][1]._conn
                assert created_engines[1][1]._conn.tx is not created_engines[2][1]._conn.tx
                assert all(
                    kw.get("join_transaction_mode") == "create_savepoint" for kw in sessionmaker_calls
                )
                assert all(sess.close.await_count == 1 for sess in created_sessions)

                # Closing session schema drops once over direct URL and disposes temporary engine.
                assert next(schema_gen, None) is None
                assert len(created_engines) == 4
                teardown_url, teardown_engine = created_engines[3]
                assert "ep-falling-scene-bf0mh998." in teardown_url
                assert "-pooler" not in teardown_url
                assert "ep-winter-poetry-bf8n8w98" not in teardown_url
                assert teardown_engine.create_calls == 0
                assert teardown_engine.drop_calls == 1
                assert teardown_engine.dispose_calls == 1
                assert sum(eng.create_calls for _, eng in created_engines) == 1
                assert sum(eng.drop_calls for _, eng in created_engines) == 1
        finally:
            get_settings.cache_clear()

    @pytest.mark.asyncio
    async def test_fastapi_requests_share_test_transaction_with_preserved_lifespan_and_overrides(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.core.config import get_settings

        get_settings.cache_clear()
        _configure_neon_test_env(monkeypatch)
        original_factory = db_session_module.get_session_factory
        runtime_engine = _FakeLifecycleEngine()
        sessionmaker_calls: list[dict[str, object]] = []
        request_sessions: list[_InMemoryTxSession] = []

        def fake_sessionmaker(**kwargs: object) -> MagicMock:
            sessionmaker_calls.append(kwargs)

            def _spawn() -> _InMemoryTxSession:
                sess = _InMemoryTxSession()
                request_sessions.append(sess)
                return sess

            return MagicMock(side_effect=_spawn)

        try:
            with patch("tests.integration.conftest.async_sessionmaker", side_effect=fake_sessionmaker):
                gen_conn = db_connection.__wrapped__(runtime_engine)
                conn = await gen_conn.__anext__()

                app = create_app()

                @app.post("/_test-tx/write")
                async def _write(session: Annotated[AsyncSession, Depends(get_db_session)]) -> dict[str, int]:
                    return {"session_id": id(session)}

                @app.get("/_test-tx/read")
                async def _read(session: Annotated[AsyncSession, Depends(get_db_session)]) -> dict[str, int]:
                    return {"session_id": id(session)}

                async with (
                    app.router.lifespan_context(app),
                    AsyncClient(transport=ASGITransport(app=app), base_url="http://testserver") as client,
                ):
                    res_write = await client.post("/_test-tx/write")
                    res_read = await client.get("/_test-tx/read")
                    assert res_write.status_code == 200
                    assert res_read.status_code == 200
                    assert res_write.json()["session_id"] != res_read.json()["session_id"]

                    # Explicit dependency_overrides on get_db_session remain honored.
                    override_session = _InMemoryTxSession()

                    async def _custom_override() -> object:
                        yield override_session

                    override_app = create_app()
                    override_app.dependency_overrides[get_db_session] = _custom_override

                    @override_app.get("/_test-tx/override")
                    async def _overridden(
                        session: Annotated[AsyncSession, Depends(get_db_session)],
                    ) -> dict[str, int]:
                        return {"session_id": id(session)}

                    async with AsyncClient(
                        transport=ASGITransport(app=override_app), base_url="http://testserver"
                    ) as override_client:
                        res_ov = await override_client.get("/_test-tx/override")
                        assert res_ov.status_code == 200
                        assert res_ov.json()["session_id"] == id(override_session)

                # Both un-overridden API requests used the outer test connection's savepoint factory
                # and released savepoints via commit(), keeping the outer transaction active until teardown.
                assert len(sessionmaker_calls) == 1
                assert sessionmaker_calls[0]["bind"] is conn
                assert sessionmaker_calls[0]["join_transaction_mode"] == "create_savepoint"
                assert len(request_sessions) == 2
                assert all(sess.commit.await_count == 1 for sess in request_sessions)
                assert all(sess.close.await_count == 1 for sess in request_sessions)
                assert conn.tx.is_active is True
                conn.tx.rollback.assert_not_awaited()
                assert runtime_engine.dispose_calls == 0

                with pytest.raises(StopAsyncIteration):
                    await gen_conn.__anext__()

            conn.tx.rollback.assert_awaited_once()
            assert conn.close_calls == 1
            assert db_session_module.get_session_factory is original_factory
        finally:
            db_session_module.get_session_factory = original_factory
            get_settings.cache_clear()

    @pytest.mark.asyncio
    async def test_rollback_occurs_after_both_successful_and_failed_tests(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.core.config import get_settings

        get_settings.cache_clear()
        _configure_neon_test_env(monkeypatch)
        original_factory = db_session_module.get_session_factory

        def fake_sessionmaker(**_kwargs: object) -> MagicMock:
            return MagicMock(side_effect=lambda: _InMemoryTxSession())

        try:
            with patch("tests.integration.conftest.async_sessionmaker", side_effect=fake_sessionmaker):
                # Clean test path: session closes, outer transaction rolls back, connection closes.
                eng_ok = _FakeLifecycleEngine()
                gen_conn_ok = db_connection.__wrapped__(eng_ok)
                conn_ok = await gen_conn_ok.__anext__()
                gen_sess_ok = db_session.__wrapped__(conn_ok)
                sess_ok = await gen_sess_ok.__anext__()

                with pytest.raises(StopAsyncIteration):
                    await gen_sess_ok.__anext__()
                sess_ok.close.assert_awaited_once()
                with pytest.raises(StopAsyncIteration):
                    await gen_conn_ok.__anext__()
                conn_ok.tx.rollback.assert_awaited_once()
                assert conn_ok.close_calls == 1

                # Failed test path: primary AssertionError propagates, session closes, rollback + close run.
                eng_fail = _FakeLifecycleEngine()
                gen_conn_fail = db_connection.__wrapped__(eng_fail)
                conn_fail = await gen_conn_fail.__anext__()
                gen_sess_fail = db_session.__wrapped__(conn_fail)
                sess_fail = await gen_sess_fail.__anext__()

                with pytest.raises(AssertionError, match="test assertion failed"):
                    await gen_sess_fail.athrow(AssertionError("test assertion failed"))
                sess_fail.close.assert_awaited_once()
                with pytest.raises(AssertionError, match="test assertion failed"):
                    await gen_conn_fail.athrow(AssertionError("test assertion failed"))
                conn_fail.tx.rollback.assert_awaited_once()
                assert conn_fail.close_calls == 1
                assert db_session_module.get_session_factory is original_factory
        finally:
            db_session_module.get_session_factory = original_factory
            get_settings.cache_clear()

    @pytest.mark.asyncio
    async def test_migration_suite_skips_on_neon_without_invoking_session_schema_fixture(
        self, monkeypatch: pytest.MonkeyPatch
    ) -> None:
        from app.core.config import get_settings

        get_settings.cache_clear()
        _configure_neon_test_env(monkeypatch)
        try:
            with (
                patch("tests.integration.conftest._setup_session_schema") as mock_setup_schema,
                patch("tests.integration.conftest.create_db_engine") as mock_create_engine,
                patch("tests.integration.test_migrations.asyncpg.connect", new=AsyncMock()) as mock_connect,
            ):
                gen = migration_test_database_url.__wrapped__()
                with pytest.raises(Skipped, match="ep-falling-scene-bf0mh998"):
                    await gen.__anext__()
                mock_setup_schema.assert_not_called()
                mock_create_engine.assert_not_called()
                mock_connect.assert_not_called()
        finally:
            get_settings.cache_clear()

    @pytest.mark.asyncio
    async def test_multi_request_planning_client_uses_shared_db_connection_with_savepoint_mode(
        self,
    ) -> None:
        from tests.integration.test_planning_api import multi_request_planning_client

        fake_conn = _FakeConnection()
        captured_kwargs: dict[str, object] = {}
        spawned_sessions: list[_InMemoryTxSession] = []

        def fake_planning_sessionmaker(**kwargs: object) -> MagicMock:
            captured_kwargs.update(kwargs)

            def _spawn() -> _InMemoryTxSession:
                sess = _InMemoryTxSession()
                spawned_sessions.append(sess)
                return sess

            return MagicMock(side_effect=_spawn)

        with patch(
            "tests.integration.test_planning_api.async_sessionmaker",
            side_effect=fake_planning_sessionmaker,
        ):
            gen_client = multi_request_planning_client.__wrapped__(fake_conn)
            client = await gen_client.__anext__()
            app = client._transport.app  # type: ignore[union-attr]
            override_dep = app.dependency_overrides[get_db_session]

            for _ in range(2):
                dep_gen = override_dep()
                _sess = await dep_gen.__anext__()
                with pytest.raises(StopAsyncIteration):
                    await dep_gen.__anext__()

            with pytest.raises(StopAsyncIteration):
                await gen_client.__anext__()

        assert captured_kwargs["bind"] is fake_conn
        assert captured_kwargs["join_transaction_mode"] == "create_savepoint"
        assert len(spawned_sessions) == 2
        assert all(sess.commit.await_count == 1 for sess in spawned_sessions)
        fake_conn.tx.rollback.assert_not_awaited()
