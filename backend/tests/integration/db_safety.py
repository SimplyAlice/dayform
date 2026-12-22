"""Fail-closed database target validation and runtime isolation for integration tests.

Integration test fixtures execute destructive schema lifecycle operations
(``Base.metadata.create_all`` / ``Base.metadata.drop_all`` and, for local
migration tests, ``CREATE DATABASE`` / ``DROP DATABASE``). This module guarantees
that both test fixtures AND process-global application singletons
(``get_settings()``, ``app.main.settings``, ``get_engine()``,
``get_session_factory()``, ``get_db_session()``, and ``dispose_engine()``):

1. Prefer explicit ``TEST_DATABASE_URL`` and ``TEST_DIRECT_DATABASE_URL``.
2. Never silently fall back to production ``DATABASE_URL`` / ``DIRECT_DATABASE_URL``.
3. Detect and reject production Neon endpoints sourced from ``os.environ``,
   explicit fallback URLs, validated ``Settings``, or on-disk ``.env`` files.
4. Reject mismatched Neon endpoints across runtime and direct URLs.
5. Require ``ENVIRONMENT=testing`` for destructive fixtures.
6. Never include passwords or full connection strings in error messages.
"""

from __future__ import annotations

import os
import sys
import urllib.parse
from collections.abc import Iterable, Iterator, Mapping
from contextlib import contextmanager, suppress
from dataclasses import dataclass
from pathlib import Path

from pydantic import ValidationError

from app.core.config import (
    Environment,
    derive_direct_database_url,
    extract_neon_endpoint_id,
    get_settings,
    is_neon_host,
    normalize_asyncpg_database_url,
)
from app.infrastructure.cache.redis import get_redis_pool
from app.infrastructure.db.session import get_engine, get_session_factory

# Dedicated Dayform Neon production branch endpoint (`production` / `br-fancy-shape-bfz6tump`).
KNOWN_PRODUCTION_NEON_ENDPOINT_IDS: frozenset[str] = frozenset({"ep-winter-poetry-bf8n8w98"})

_BACKEND_ROOT = Path(__file__).resolve().parents[2]
_LOCAL_DB_HOSTS: frozenset[str] = frozenset({"localhost", "127.0.0.1", "::1", "postgres"})
_RECOGNIZED_TEST_ENVIRONMENTS: frozenset[str] = frozenset({Environment.TESTING.value})


class IntegrationDatabaseSafetyError(RuntimeError):
    """Raised when integration test database configuration is unsafe or ambiguous."""


@dataclass(frozen=True, slots=True)
class IntegrationDatabaseConfig:
    """Validated, isolated database configuration for an integration test run."""

    runtime_url: str
    direct_url: str
    hostname: str
    database_name: str
    is_neon: bool
    is_local: bool
    endpoint_id: str | None
    environment: str


@dataclass(frozen=True, slots=True)
class _ActiveIsolationState:
    config: IntegrationDatabaseConfig
    blocked_prod_endpoints: frozenset[str]


_ACTIVE_ISOLATION_STATE: _ActiveIsolationState | None = None


def get_active_integration_isolation_state() -> _ActiveIsolationState | None:
    """Return active runtime isolation state when inside ``isolated_integration_database_runtime``."""
    return _ACTIVE_ISOLATION_STATE


def _is_recognized_local_test_db_name(db_name: str) -> bool:
    lowered = db_name.strip().lower()
    return lowered == "test" or lowered.startswith("test_") or lowered.endswith("_test")


def _extract_endpoint_from_raw_url(raw_url: str) -> str | None:
    cleaned = raw_url.strip()
    if not cleaned:
        return None
    try:
        normalized = normalize_asyncpg_database_url(cleaned)
        hostname = urllib.parse.urlsplit(normalized).hostname
    except ValueError:
        try:
            hostname = urllib.parse.urlsplit(cleaned).hostname
        except ValueError:
            return None
    return extract_neon_endpoint_id(hostname)


def _default_dotenv_paths() -> tuple[Path, ...]:
    candidates = [Path.cwd() / ".env", _BACKEND_ROOT / ".env", _BACKEND_ROOT.parent / ".env"]
    seen: set[Path] = set()
    unique: list[Path] = []
    for candidate in candidates:
        try:
            resolved = candidate.resolve()
        except OSError:
            resolved = candidate
        if resolved not in seen:
            seen.add(resolved)
            unique.append(candidate)
    return tuple(unique)


def _read_dotenv_neon_endpoints(dotenv_paths: Iterable[Path] | None) -> set[str]:
    paths = _default_dotenv_paths() if dotenv_paths is None else tuple(dotenv_paths)
    endpoints: set[str] = set()
    for path in paths:
        if not path.is_file():
            continue
        try:
            lines = path.read_text(encoding="utf-8").splitlines()
        except OSError:
            continue
        for raw_line in lines:
            stripped = raw_line.strip()
            if not stripped or stripped.startswith("#") or "=" not in stripped:
                continue
            key, val = stripped.split("=", 1)
            if key.strip().upper() in {"DATABASE_URL", "DIRECT_DATABASE_URL"}:
                cleaned_val = val.strip().strip('"').strip("'")
                endpoint_id = _extract_endpoint_from_raw_url(cleaned_val)
                if endpoint_id:
                    endpoints.add(endpoint_id)
    return endpoints


def _collect_blocked_production_neon_endpoints(
    environ: Mapping[str, str],
    *,
    fallback_database_url: str | None = None,
    fallback_direct_database_url: str | None = None,
    dotenv_paths: Iterable[Path] | None = None,
) -> set[str]:
    blocked = set(KNOWN_PRODUCTION_NEON_ENDPOINT_IDS)

    active_state = _ACTIVE_ISOLATION_STATE if (environ is os.environ) else None
    if active_state is not None:
        blocked.update(active_state.blocked_prod_endpoints)

    extra_prod = (environ.get("PRODUCTION_NEON_ENDPOINT_IDS") or "").strip()
    for token in extra_prod.split(","):
        item = token.strip().lower()
        if not item:
            continue
        endpoint_id = extract_neon_endpoint_id(item)
        if endpoint_id is None:
            endpoint_id = item.removesuffix("-pooler")
        if endpoint_id:
            blocked.add(endpoint_id)

    for env_key in ("DATABASE_URL", "DIRECT_DATABASE_URL"):
        raw_val = (environ.get(env_key) or "").strip()
        if not raw_val:
            continue
        # Do not treat the active runtime-isolated TEST_* URL placed into os.environ as a prod collision.
        if active_state is not None and (
            (env_key == "DATABASE_URL" and raw_val == active_state.config.runtime_url)
            or (env_key == "DIRECT_DATABASE_URL" and raw_val == active_state.config.direct_url)
        ):
            continue
        endpoint_id = _extract_endpoint_from_raw_url(raw_val)
        if endpoint_id:
            blocked.add(endpoint_id)

    for fallback_val in (fallback_database_url, fallback_direct_database_url):
        raw_fallback = (fallback_val or "").strip()
        if not raw_fallback:
            continue
        if active_state is not None and raw_fallback in {
            active_state.config.runtime_url,
            active_state.config.direct_url,
        }:
            continue
        endpoint_id = _extract_endpoint_from_raw_url(raw_fallback)
        if endpoint_id:
            blocked.add(endpoint_id)

    blocked.update(_read_dotenv_neon_endpoints(dotenv_paths))
    return blocked


def resolve_integration_database_config(
    environ: Mapping[str, str] | None = None,
    *,
    fallback_database_url: str | None = None,
    fallback_direct_database_url: str | None = None,
    fallback_environment: str | None = None,
    dotenv_paths: Iterable[Path] | None = None,
) -> IntegrationDatabaseConfig:
    """Resolve and validate the target database for integration tests.

    Fails closed unless all safety checks pass, preferring ``TEST_DATABASE_URL``
    (and optional ``TEST_DIRECT_DATABASE_URL``) and permitting fallback only to a
    local test database (``*_test`` on ``localhost`` / ``127.0.0.1`` / ``postgres``).
    """
    env = os.environ if environ is None else environ

    effective_env = (env.get("ENVIRONMENT") or fallback_environment or "").strip().lower()
    if effective_env not in _RECOGNIZED_TEST_ENVIRONMENTS:
        msg = (
            "Destructive integration test fixtures require ENVIRONMENT='testing', "
            f"got {effective_env!r}."
        )
        raise IntegrationDatabaseSafetyError(msg)

    raw_test_db = (env.get("TEST_DATABASE_URL") or "").strip()
    raw_test_direct = (env.get("TEST_DIRECT_DATABASE_URL") or "").strip()

    if not raw_test_db and raw_test_direct:
        msg = (
            "TEST_DIRECT_DATABASE_URL is set without TEST_DATABASE_URL; configure "
            "TEST_DATABASE_URL explicitly so integration tests never fall back to DATABASE_URL."
        )
        raise IntegrationDatabaseSafetyError(msg)

    blocked_prod_endpoints = _collect_blocked_production_neon_endpoints(
        env,
        fallback_database_url=fallback_database_url,
        fallback_direct_database_url=fallback_direct_database_url,
        dotenv_paths=dotenv_paths,
    )

    if raw_test_db:
        try:
            runtime_url = normalize_asyncpg_database_url(raw_test_db)
        except ValueError as exc:
            msg = f"Invalid TEST_DATABASE_URL configuration: {exc}"
            raise IntegrationDatabaseSafetyError(msg) from None

        parsed_runtime = urllib.parse.urlsplit(runtime_url)
        hostname = (parsed_runtime.hostname or "").lower()
        database_name = parsed_runtime.path.lstrip("/")
        neon = is_neon_host(hostname)
        local = hostname in _LOCAL_DB_HOSTS
        endpoint_id = extract_neon_endpoint_id(hostname)

        if neon:
            if not endpoint_id:
                msg = "TEST_DATABASE_URL Neon hostname does not contain a valid endpoint ID."
                raise IntegrationDatabaseSafetyError(msg)
            if endpoint_id in KNOWN_PRODUCTION_NEON_ENDPOINT_IDS:
                msg = (
                    f"Refusing to run integration tests against production Neon endpoint "
                    f"{endpoint_id!r}."
                )
                raise IntegrationDatabaseSafetyError(msg)
            if endpoint_id in blocked_prod_endpoints:
                msg = (
                    f"Refusing to run integration tests against Neon endpoint {endpoint_id!r} "
                    "because it matches a production/non-test DATABASE_URL or DIRECT_DATABASE_URL."
                )
                raise IntegrationDatabaseSafetyError(msg)
        elif not local:
            msg = (
                f"TEST_DATABASE_URL targets unsupported remote host {hostname!r}; expected a "
                "Neon integration-test endpoint or local Docker PostgreSQL test host."
            )
            raise IntegrationDatabaseSafetyError(msg)

        if raw_test_direct:
            try:
                direct_url = derive_direct_database_url(runtime_url, raw_test_direct)
            except ValueError as exc:
                safe_reason = str(exc).replace("DIRECT_DATABASE_URL", "TEST_DIRECT_DATABASE_URL").replace(
                    "DATABASE_URL", "TEST_DATABASE_URL"
                )
                msg = f"Invalid TEST_DIRECT_DATABASE_URL configuration: {safe_reason}"
                raise IntegrationDatabaseSafetyError(msg) from None

            direct_endpoint = extract_neon_endpoint_id(urllib.parse.urlsplit(direct_url).hostname)
            if direct_endpoint and direct_endpoint in blocked_prod_endpoints:
                msg = (
                    f"Refusing to run integration tests: TEST_DIRECT_DATABASE_URL targets "
                    f"blocked Neon endpoint {direct_endpoint!r}."
                )
                raise IntegrationDatabaseSafetyError(msg)
        else:
            direct_url = derive_direct_database_url(runtime_url, None)

        cfg = IntegrationDatabaseConfig(
            runtime_url=runtime_url,
            direct_url=direct_url,
            hostname=hostname,
            database_name=database_name,
            is_neon=neon,
            is_local=local,
            endpoint_id=endpoint_id,
            environment=effective_env,
        )
        assert_safe_for_destructive_schema_ops(cfg)
        return cfg

    # No TEST_DATABASE_URL set: allow fallback ONLY to an explicit local *_test database.
    candidate = (env.get("DATABASE_URL") or "").strip() or (fallback_database_url or "").strip()
    if not candidate:
        msg = "TEST_DATABASE_URL is not set and no local test database URL is configured."
        raise IntegrationDatabaseSafetyError(msg)

    try:
        runtime_url = normalize_asyncpg_database_url(candidate)
    except ValueError as exc:
        msg = f"Invalid fallback local DATABASE_URL configuration: {exc}"
        raise IntegrationDatabaseSafetyError(msg) from None

    parsed_local = urllib.parse.urlsplit(runtime_url)
    hostname = (parsed_local.hostname or "").lower()
    database_name = parsed_local.path.lstrip("/")

    if is_neon_host(hostname) or hostname not in _LOCAL_DB_HOSTS:
        msg = (
            f"TEST_DATABASE_URL is not set; refusing to fall back to non-local DATABASE_URL host "
            f"{hostname!r}. Set TEST_DATABASE_URL explicitly to a disposable test database."
        )
        raise IntegrationDatabaseSafetyError(msg)

    if not _is_recognized_local_test_db_name(database_name):
        msg = (
            f"TEST_DATABASE_URL is not set; refusing destructive integration fixtures against local "
            f"non-test database {database_name!r} on host {hostname!r}. Use a '*_test' database or "
            "set TEST_DATABASE_URL explicitly."
        )
        raise IntegrationDatabaseSafetyError(msg)

    cfg = IntegrationDatabaseConfig(
        runtime_url=runtime_url,
        direct_url=runtime_url,
        hostname=hostname,
        database_name=database_name,
        is_neon=False,
        is_local=True,
        endpoint_id=None,
        environment=effective_env,
    )
    assert_safe_for_destructive_schema_ops(cfg)
    return cfg


def assert_safe_for_destructive_schema_ops(config: IntegrationDatabaseConfig) -> None:
    """Re-verify before creating tables or executing ``Base.metadata.drop_all()``."""
    if config.environment not in _RECOGNIZED_TEST_ENVIRONMENTS:
        msg = (
            "Refusing destructive schema operation outside ENVIRONMENT='testing' "
            f"(got {config.environment!r})."
        )
        raise IntegrationDatabaseSafetyError(msg)

    runtime_host = (urllib.parse.urlsplit(config.runtime_url).hostname or "").lower()
    direct_host = (urllib.parse.urlsplit(config.direct_url).hostname or "").lower()

    if is_neon_host(runtime_host) or is_neon_host(direct_host):
        runtime_ep = extract_neon_endpoint_id(runtime_host)
        direct_ep = extract_neon_endpoint_id(direct_host)
        if not runtime_ep or not direct_ep:
            msg = "Refusing destructive schema operation: invalid Neon endpoint hostname."
            raise IntegrationDatabaseSafetyError(msg)
        if runtime_ep in KNOWN_PRODUCTION_NEON_ENDPOINT_IDS or direct_ep in KNOWN_PRODUCTION_NEON_ENDPOINT_IDS:
            msg = "Refusing destructive schema operation against production Neon endpoint."
            raise IntegrationDatabaseSafetyError(msg)
        if runtime_ep != direct_ep or runtime_ep != config.endpoint_id:
            msg = (
                "Refusing destructive schema operation: Neon runtime and direct endpoints do not "
                f"match ({runtime_ep!r} vs {direct_ep!r})."
            )
            raise IntegrationDatabaseSafetyError(msg)
        return

    if not config.is_local or runtime_host not in _LOCAL_DB_HOSTS or direct_host not in _LOCAL_DB_HOSTS:
        msg = f"Refusing destructive schema operation on non-local host {runtime_host!r}."
        raise IntegrationDatabaseSafetyError(msg)


def assert_local_disposable_migration_url(database_url: str) -> None:
    """Validate that a database URL targets only a local disposable test database."""
    try:
        normalized = normalize_asyncpg_database_url(database_url)
    except ValueError as exc:
        msg = f"Refusing local migration operation: invalid database URL ({exc})"
        raise IntegrationDatabaseSafetyError(msg) from None

    parsed = urllib.parse.urlsplit(normalized)
    hostname = (parsed.hostname or "").lower()
    database_name = parsed.path.lstrip("/")

    if is_neon_host(hostname):
        msg = "Refusing destructive local migration operation against a Neon hostname."
        raise IntegrationDatabaseSafetyError(msg)
    if hostname not in _LOCAL_DB_HOSTS:
        msg = f"Refusing destructive local migration operation on non-local host {hostname!r}."
        raise IntegrationDatabaseSafetyError(msg)
    if not _is_recognized_local_test_db_name(database_name):
        msg = (
            f"Refusing destructive local migration operation against non-test database "
            f"{database_name!r}."
        )
        raise IntegrationDatabaseSafetyError(msg)


def resolve_local_migration_test_database_config(
    environ: Mapping[str, str] | None = None,
    *,
    fallback_database_url: str | None = None,
    fallback_direct_database_url: str | None = None,
    fallback_environment: str | None = None,
    dotenv_paths: Iterable[Path] | None = None,
) -> tuple[IntegrationDatabaseConfig | None, str | None]:
    """Validate target for destructive ``CREATE DATABASE`` / ``DROP DATABASE`` migration tests.

    Returns ``(config, None)`` for a safe local disposable PostgreSQL target, or
    ``(None, skip_reason)`` on a valid Neon integration-test target so those
    local-only tests skip explicitly without failing closed unnecessarily. Unsafe
    targets (e.g. production Neon, missing test URL with Neon env, non-testing env)
    still raise ``IntegrationDatabaseSafetyError``.
    """
    cfg = resolve_integration_database_config(
        environ,
        fallback_database_url=fallback_database_url,
        fallback_direct_database_url=fallback_direct_database_url,
        fallback_environment=fallback_environment,
        dotenv_paths=dotenv_paths,
    )
    if cfg.is_neon:
        skip_reason = (
            f"Skipping destructive CREATE/DROP DATABASE migration tests on Neon endpoint "
            f"{cfg.endpoint_id!r}: test_migrations.py is restricted to local disposable PostgreSQL. "
            "Verify Neon migrations via `python -m app.infrastructure.db.migrate` against TEST_DIRECT_DATABASE_URL."
        )
        return None, skip_reason
    if not cfg.is_local:
        msg = f"Refusing destructive CREATE/DROP DATABASE migration tests on non-local host {cfg.hostname!r}."
        raise IntegrationDatabaseSafetyError(msg)
    return cfg, None


def _probe_base_settings() -> tuple[str | None, str | None, str | None]:
    try:
        base_settings = get_settings()
    except ValidationError:
        return None, None, None
    return (
        base_settings.database_url,
        base_settings.direct_database_url,
        base_settings.environment.value,
    )


def _clear_app_caches() -> None:
    if callable(getattr(get_session_factory, "cache_clear", None)):
        get_session_factory.cache_clear()
    if callable(getattr(get_engine, "cache_clear", None)):
        get_engine.cache_clear()
    if callable(getattr(get_redis_pool, "cache_clear", None)):
        get_redis_pool.cache_clear()
    if callable(getattr(get_settings, "cache_clear", None)):
        get_settings.cache_clear()


@contextmanager
def isolated_integration_database_runtime(
    *,
    dotenv_paths: Iterable[Path] | None = None,
) -> Iterator[IntegrationDatabaseConfig]:
    """Isolate process-global application settings and DB singletons for integration tests.

    Validates target configuration BEFORE modifying ``os.environ``, ``get_settings()``,
    ``app.main.settings``, ``get_engine()``, or ``get_session_factory()``, and ensures
    any pre-cached production ``.env`` configuration is cleared and replaced for the
    duration of the integration test package.
    """
    global _ACTIVE_ISOLATION_STATE

    fallback_db, fallback_direct, fallback_env = _probe_base_settings()
    blocked_prod = _collect_blocked_production_neon_endpoints(
        os.environ,
        fallback_database_url=fallback_db,
        fallback_direct_database_url=fallback_direct,
        dotenv_paths=dotenv_paths,
    )
    db_cfg = resolve_integration_database_config(
        os.environ,
        fallback_database_url=fallback_db,
        fallback_direct_database_url=fallback_direct,
        fallback_environment=fallback_env,
        dotenv_paths=dotenv_paths,
    )
    assert_safe_for_destructive_schema_ops(db_cfg)

    env_keys = ("ENVIRONMENT", "DATABASE_URL", "DIRECT_DATABASE_URL", "RUN_MIGRATIONS_ON_STARTUP")
    previous_env = {key: os.environ.get(key) for key in env_keys}
    previous_state = _ACTIVE_ISOLATION_STATE
    app_main_module = sys.modules.get("app.main")
    had_app_main_settings = app_main_module is not None and hasattr(app_main_module, "settings")
    previous_app_main_settings = getattr(app_main_module, "settings", None) if had_app_main_settings else None

    # Refuse to run if a global engine pointing at a blocked production Neon endpoint already exists.
    engine_cache_info = getattr(get_engine, "cache_info", None)
    if callable(engine_cache_info) and engine_cache_info().currsize > 0:
        existing_engine = get_engine()
        existing_host = (getattr(getattr(existing_engine, "url", None), "host", None) or "").lower()
        existing_ep = extract_neon_endpoint_id(existing_host)
        if existing_ep and existing_ep in blocked_prod:
            msg = (
                "Refusing to start integration tests: process-global engine is already "
                f"initialized against blocked production Neon endpoint {existing_ep!r}."
            )
            raise IntegrationDatabaseSafetyError(msg)
        _clear_app_caches()

    try:
        os.environ["ENVIRONMENT"] = db_cfg.environment
        os.environ["DATABASE_URL"] = db_cfg.runtime_url
        os.environ["DIRECT_DATABASE_URL"] = db_cfg.direct_url if db_cfg.is_neon else ""
        os.environ["RUN_MIGRATIONS_ON_STARTUP"] = "0"

        _ACTIVE_ISOLATION_STATE = _ActiveIsolationState(
            config=db_cfg,
            blocked_prod_endpoints=frozenset(blocked_prod),
        )
        _clear_app_caches()

        expected_direct = db_cfg.direct_url if db_cfg.is_neon else None
        isolated_settings = get_settings()
        if (
            isolated_settings.database_url != db_cfg.runtime_url
            or isolated_settings.direct_database_url != expected_direct
            or isolated_settings.environment is not Environment.TESTING
        ):
            msg = "Failed closed: process-global Settings did not resolve to isolated integration-test DB."
            raise IntegrationDatabaseSafetyError(msg)

        app_main_module = sys.modules.get("app.main")
        if app_main_module is not None:
            app_main_module.settings = isolated_settings

        yield db_cfg
    finally:
        _ACTIVE_ISOLATION_STATE = previous_state
        for key, prev_val in previous_env.items():
            if prev_val is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = prev_val
        _clear_app_caches()
        app_main_module = sys.modules.get("app.main")
        if app_main_module is not None:
            if had_app_main_settings:
                app_main_module.settings = previous_app_main_settings
            else:
                with suppress(ValidationError):
                    app_main_module.settings = get_settings()
