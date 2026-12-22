"""Focused unit tests for PostgreSQL & Neon connection normalization, SSL validation,
pooled PgBouncer prepared-statement safety, engine recycling, and Alembic direct URLs.
"""

from __future__ import annotations

import configparser
import inspect
import ssl
from unittest.mock import MagicMock, patch

import pytest
from pydantic import ValidationError
from sqlalchemy.engine import make_url

from app.core.config import (
    Environment,
    Settings,
    derive_direct_database_url,
    extract_neon_endpoint_id,
    is_neon_host,
    is_neon_pooler_host,
    is_neon_pooler_url,
    normalize_asyncpg_database_url,
    normalize_neon_host,
    resolve_asyncpg_connect_config,
)

_SQLALCHEMY_ADAPTER_ONLY_KWARGS = frozenset(
    {
        "async_fallback",
        "async_creator_fn",
        "prepared_statement_cache_size",
        "prepared_statement_name_func",
    }
)

# Exact parameter set of `asyncpg.connect` (asyncpg 0.30.0) so we can validate
# driver argument compatibility even if the host OS blocks `_ctypes.pyd`.
_KNOWN_ASYNCPG_CONNECT_PARAMS = frozenset(
    {
        "dsn",
        "host",
        "port",
        "user",
        "password",
        "passfile",
        "database",
        "loop",
        "timeout",
        "statement_cache_size",
        "max_cached_statement_lifetime",
        "max_cacheable_statement_size",
        "command_timeout",
        "ssl",
        "direct_tls",
        "connection_class",
        "record_class",
        "server_settings",
        "target_session_attrs",
        "krbsrvname",
        "gsslib",
    }
)


def _effective_asyncpg_kwargs(database_url: str) -> tuple[dict[str, object], dict[str, object]]:
    """Simulate SQLAlchemy's `PGDialect_asyncpg` + `AsyncAdapt_asyncpg_dbapi.connect`
    argument assembly and verify every driver argument matches `asyncpg.connect`.
    """
    cfg = resolve_asyncpg_connect_config(database_url)
    url = make_url(cfg.sqlalchemy_url)
    cparams: dict[str, object] = url.translate_connect_args(username="user")
    cparams.update(url.query)
    merged: dict[str, object] = {**cparams, **cfg.connect_args}

    driver_kwargs = {k: v for k, v in merged.items() if k not in _SQLALCHEMY_ADAPTER_ONLY_KWARGS}
    try:
        import asyncpg  # type: ignore[import-untyped]

        valid_asyncpg_params = set(inspect.signature(asyncpg.connect).parameters)
    except ImportError:
        valid_asyncpg_params = set(_KNOWN_ASYNCPG_CONNECT_PARAMS)

    unexpected = set(driver_kwargs) - valid_asyncpg_params
    assert not unexpected, f"Unexpected asyncpg.connect kwargs: {unexpected}"
    return merged, driver_kwargs


class TestSchemeAndCredentialNormalization:
    def test_local_asyncpg_url_is_unchanged(self) -> None:
        raw = "postgresql+asyncpg://dayform:dayform@postgres:5432/dayform_test"
        assert normalize_asyncpg_database_url(raw) == raw

    @pytest.mark.parametrize(
        "scheme",
        [
            "postgres://",
            "postgresql://",
            "postgresql+asyncpg://",
            "POSTGRES://",
            "POSTGRESQL://",
        ],
    )
    def test_normalizes_postgres_schemes_and_preserves_encoded_credentials(self, scheme: str) -> None:
        raw = f"{scheme}neondb_owner:S3cr%40t%23P%2Fss%2B1@ep-calm-meadow-a1b2c3.us-west-2.aws.neon.tech/neondb?sslmode=require"
        normalized = normalize_asyncpg_database_url(raw)
        assert normalized == (
            "postgresql+asyncpg://neondb_owner:S3cr%40t%23P%2Fss%2B1"
            "@ep-calm-meadow-a1b2c3.us-west-2.aws.neon.tech/neondb?ssl=require"
        )

    def test_neon_console_url_with_sslmode_and_channel_binding_normalizes_cleanly(self) -> None:
        raw = (
            "postgresql://neondb_owner:secret123"
            "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb"
            "?sslmode=require&channel_binding=require"
        )
        normalized = normalize_asyncpg_database_url(raw)
        assert normalized == (
            "postgresql+asyncpg://neondb_owner:secret123"
            "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb?ssl=require"
        )
        _, driver_kwargs = _effective_asyncpg_kwargs(raw)
        assert driver_kwargs["ssl"] == "require"
        assert "sslmode" not in driver_kwargs
        assert "channel_binding" not in driver_kwargs

    def test_neon_url_without_ssl_param_defaults_to_ssl_require(self) -> None:
        raw = "postgresql://neondb_owner:secret123@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb"
        normalized = normalize_asyncpg_database_url(raw)
        assert normalized.endswith("/neondb?ssl=require")
        cfg = resolve_asyncpg_connect_config(raw)
        assert cfg.ssl_mode == "require"
        assert cfg.connect_args["ssl"] == "require"


class TestSslAndSecurityValidation:
    @pytest.mark.parametrize(
        ("query", "expected_check_hostname"),
        [
            ("sslmode=verify-full", True),
            ("sslmode=verify-full&sslrootcert=system", True),
            ("sslrootcert=system", True),
            ("ssl=true", True),
            ("ssl=1", True),
            ("sslmode=verify-ca", False),
        ],
    )
    def test_strict_ssl_modes_build_verified_ssl_context(
        self, query: str, expected_check_hostname: bool
    ) -> None:
        raw = f"postgresql://neondb_owner:secret@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?{query}"
        _, driver_kwargs = _effective_asyncpg_kwargs(raw)
        ssl_arg = driver_kwargs["ssl"]
        assert isinstance(ssl_arg, ssl.SSLContext)
        assert ssl_arg.verify_mode == ssl.CERT_REQUIRED
        assert ssl_arg.check_hostname is expected_check_hostname
        assert ssl_arg.minimum_version >= ssl.TLSVersion.TLSv1_2

    @pytest.mark.parametrize(
        "weak_query",
        [
            "sslmode=disable",
            "sslmode=allow",
            "sslmode=prefer",
            "ssl=disable",
            "ssl=false",
            "ssl=0",
        ],
    )
    def test_rejects_disabled_or_downgradeable_ssl_on_neon_hosts(self, weak_query: str) -> None:
        secret = "SuperSecretNeonPass99!"
        raw = f"postgresql://neondb_owner:{secret}@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?{weak_query}"
        with pytest.raises(ValueError, match="Neon PostgreSQL connections require TLS") as exc_info:
            normalize_asyncpg_database_url(raw)
        assert secret not in str(exc_info.value)

    def test_allows_sslmode_disable_on_local_non_neon_host(self) -> None:
        raw = "postgresql://dayform:dayform@localhost:5432/dayform_test?sslmode=disable"
        cfg = resolve_asyncpg_connect_config(raw)
        assert cfg.ssl_mode == "disable"
        assert cfg.connect_args["ssl"] is False

    @pytest.mark.parametrize("weak_mode", ["disable", "allow", "prefer"])
    def test_rejects_channel_binding_require_without_required_tls_on_any_host(self, weak_mode: str) -> None:
        raw = f"postgresql://dayform:dayform@db.example.internal:5432/dayform?sslmode={weak_mode}&channel_binding=require"
        with pytest.raises(ValueError, match="channel_binding='require' requires TLS"):
            normalize_asyncpg_database_url(raw)

    def test_channel_binding_require_upgrades_unspecified_ssl_on_non_neon_host(self) -> None:
        raw = "postgresql://dayform:dayform@db.example.internal:5432/dayform?channel_binding=require"
        cfg = resolve_asyncpg_connect_config(raw)
        assert cfg.ssl_mode == "require"
        assert cfg.connect_args["ssl"] == "require"

    @pytest.mark.parametrize(
        ("bad_url", "expected_pattern"),
        [
            ("mysql://user:topsecret@localhost:3306/db", "Unsupported database URL scheme"),
            ("   ", "must not be empty"),
            ("postgresql:///neondb", "must include a hostname"),
            (
                "postgresql://user:[topsecret]@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb",
                "Database URL is malformed",
            ),
            (
                "postgresql://ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?sslmode=require",
                "Neon PostgreSQL connection URL must include both username and password",
            ),
            (
                "postgresql://neondb_owner:@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?sslmode=require",
                "Neon PostgreSQL connection URL must include both username and password",
            ),
            ("postgresql://user:topsecret@localhost:notaport/neondb", "invalid port"),
            ("postgresql://user:topsecret@localhost:5432/", "valid database name"),
            ("postgresql://user:topsecret@localhost:5432/db?sslmode=bogus", "Invalid sslmode"),
            ("postgresql://user:topsecret@localhost:5432/db?ssl=bogus", "Invalid ssl="),
            (
                "postgresql://user:topsecret@localhost:5432/db?channel_binding=bogus",
                "Invalid channel_binding",
            ),
            (
                "postgresql://user:topsecret@localhost:5432/db?sslmode=require&ssl=disable",
                "Conflicting SSL parameters",
            ),
            (
                "postgresql://user:topsecret@localhost:5432/db?sslmode=disable&sslmode=require",
                "Duplicate query parameter 'sslmode'",
            ),
            (
                "postgresql://user:topsecret@localhost:5432/db?SSLMODE=disable&sslmode=require",
                "Duplicate query parameter 'sslmode'",
            ),
            (
                "postgresql://user:topsecret@localhost:5432/db?ssl_mode=require",
                "Unsupported PostgreSQL/asyncpg query parameter 'ssl_mode'",
            ),
            (
                "postgresql://user:topsecret@localhost:5432/db?sslmode=disable&sslrootcert=system",
                "sslrootcert requires TLS",
            ),
            (
                "postgresql://user:topsecret@localhost:5432/db?sslmode=prefer&sslrootcert=/tmp/ca.pem",
                "sslrootcert requires TLS",
            ),
            (
                "postgresql://user:topsecret@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?sslmode=require&sslrootcert=system",
                "sslrootcert='system' requires sslmode='verify-full'",
            ),
        ],
    )
    def test_rejects_malformed_or_insecure_urls_without_leaking_password(
        self, bad_url: str, expected_pattern: str
    ) -> None:
        with pytest.raises(ValueError, match=expected_pattern) as exc_info:
            normalize_asyncpg_database_url(bad_url)
        assert "topsecret" not in str(exc_info.value)

    def test_nonexistent_custom_sslrootcert_raises_value_error(self) -> None:
        raw = (
            "postgresql://neondb_owner:secret@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb"
            "?sslmode=verify-full&sslrootcert=/nonexistent/path/to/root.crt"
        )
        with pytest.raises(ValueError, match="Failed to load SSL CA certificate"):
            resolve_asyncpg_connect_config(raw)


class TestNeonPoolerAndConnectArgs:
    @pytest.mark.parametrize(
        "hostname",
        [
            "ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech",
            "ep-cool-rain-123456-pooler.c-2.us-west-2.aws.neon.tech",
            "ep-cool-rain-123456-pooler.gwc.azure.neon.tech",
        ],
    )
    def test_detects_neon_pooler_hosts_and_disables_statement_caches(self, hostname: str) -> None:
        assert is_neon_host(hostname) is True
        assert is_neon_pooler_host(hostname) is True

        raw = f"postgresql://neondb_owner:secret@{hostname}/neondb?sslmode=require&channel_binding=require"
        assert is_neon_pooler_url(raw) is True

        merged, driver_kwargs = _effective_asyncpg_kwargs(raw)
        assert merged["prepared_statement_cache_size"] == 0
        assert driver_kwargs["statement_cache_size"] == 0

    def test_direct_neon_host_preserves_default_statement_caching(self) -> None:
        hostname = "ep-cool-rain-123456.us-west-2.aws.neon.tech"
        assert is_neon_host(hostname) is True
        assert is_neon_pooler_host(hostname) is False

        raw = f"postgresql://neondb_owner:secret@{hostname}/neondb?sslmode=require"
        assert is_neon_pooler_url(raw) is False

        merged, driver_kwargs = _effective_asyncpg_kwargs(raw)
        assert "prepared_statement_cache_size" not in merged
        assert "statement_cache_size" not in driver_kwargs

    def test_rejects_non_zero_statement_cache_on_neon_pooler(self) -> None:
        raw = (
            "postgresql://neondb_owner:secret"
            "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb"
            "?sslmode=require&statement_cache_size=50"
        )
        with pytest.raises(ValueError, match="Neon pooled connections require statement_cache_size=0"):
            normalize_asyncpg_database_url(raw)

    def test_maps_application_name_and_options_into_server_settings(self) -> None:
        raw = (
            "postgresql://neondb_owner:secret@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb"
            "?sslmode=require&application_name=dayform-api&command_timeout=30"
        )
        _, driver_kwargs = _effective_asyncpg_kwargs(raw)
        assert driver_kwargs["server_settings"] == {"application_name": "dayform-api"}
        assert driver_kwargs["command_timeout"] == 30.0


class TestAlembicDirectUrlAndEngineConfiguration:
    @pytest.mark.parametrize(
        ("pooled_host", "expected_direct_host"),
        [
            (
                "ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech",
                "ep-cool-rain-123456.us-west-2.aws.neon.tech",
            ),
            (
                "ep-cool-rain-123456-pooler.c-2.us-west-2.aws.neon.tech",
                "ep-cool-rain-123456.c-2.us-west-2.aws.neon.tech",
            ),
        ],
    )
    def test_derives_direct_neon_url_from_pooled_url_when_direct_not_set(
        self, pooled_host: str, expected_direct_host: str
    ) -> None:
        pooled_url = (
            f"postgresql://neondb_owner:S3cr%40t@{pooled_host}:5432/neondb"
            "?sslmode=require&channel_binding=require"
        )
        derived = derive_direct_database_url(pooled_url)
        assert derived == (
            f"postgresql+asyncpg://neondb_owner:S3cr%40t@{expected_direct_host}:5432/neondb?ssl=require"
        )
        assert is_neon_pooler_url(derived) is False

    def test_derives_direct_neon_url_and_rewrites_legacy_endpoint_option(self) -> None:
        pooled_url = (
            "postgresql://neondb_owner:secret"
            "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb"
            "?sslmode=require&options=endpoint%3Dep-cool-rain-123456-pooler"
        )
        derived = derive_direct_database_url(pooled_url)
        assert derived == (
            "postgresql+asyncpg://neondb_owner:secret"
            "@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb"
            "?ssl=require&options=endpoint%3Dep-cool-rain-123456"
        )

    def test_settings_prefers_explicit_direct_database_url_for_migrations(self) -> None:
        settings = Settings(
            secret_key="unit-test-secret",
            database_url=(
                "postgresql://neondb_owner:secret"
                "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require"
            ),
            direct_database_url=(
                "postgresql://neondb_owner:secret"
                "@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?sslmode=verify-full"
            ),
        )
        assert is_neon_pooler_url(settings.database_url) is True
        assert settings.migration_database_url == (
            "postgresql+asyncpg://neondb_owner:secret"
            "@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?ssl=verify-full"
        )

    def test_extract_and_normalize_neon_endpoint_helpers(self) -> None:
        assert (
            extract_neon_endpoint_id("ep-winter-poetry-bf8n8w98-pooler.c-5.us-west-2.aws.neon.tech")
            == "ep-winter-poetry-bf8n8w98"
        )
        assert (
            extract_neon_endpoint_id("EP-WINTER-POETRY-BF8N8W98.c-5.us-west-2.aws.neon.tech.")
            == "ep-winter-poetry-bf8n8w98"
        )
        assert (
            normalize_neon_host("EP-COOL-RAIN-123456-pooler.c-2.us-west-2.aws.neon.tech.")
            == "ep-cool-rain-123456.c-2.us-west-2.aws.neon.tech"
        )
        assert extract_neon_endpoint_id("neon.tech") is None
        assert normalize_neon_host("neon.tech") is None
        assert extract_neon_endpoint_id("console.neon.tech") is None
        assert extract_neon_endpoint_id(".neon.tech") is None
        assert extract_neon_endpoint_id("ep-cool-rain-pooler-pooler.us-west-2.aws.neon.tech") is None
        assert is_neon_pooler_host("ep-cool-rain-pooler-pooler.us-west-2.aws.neon.tech") is False
        assert extract_neon_endpoint_id("localhost") is None
        assert normalize_neon_host("postgres") is None

    def test_rejects_bare_neon_domain_or_mismatched_cluster_host_and_options_endpoint(self) -> None:
        with pytest.raises(ValueError, match="valid Neon endpoint subdomain"):
            normalize_asyncpg_database_url("postgresql://dayform_owner:S3cr3t@neon.tech/dayform?sslmode=require")

        # Same first label, different region/cluster host suffix must still be rejected.
        west_pool = (
            "postgresql://dayform_owner:S3cr3t!"
            "@ep-cool-rain-123456-pooler.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
        )
        east_direct = (
            "postgresql://dayform_owner:S3cr3t!"
            "@ep-cool-rain-123456.us-east-1.aws.neon.tech/dayform?sslmode=require"
        )
        with pytest.raises(ValueError, match="same Neon host") as exc_info:
            derive_direct_database_url(west_pool, east_direct)
        assert "S3cr3t!" not in str(exc_info.value)

        # Conflicting options=endpoint=... must fail cleanly without leaking password.
        conflicting_options = (
            "postgresql://dayform_owner:S3cr3t!"
            "@ep-falling-scene-bf0mh998-pooler.c-5.us-west-2.aws.neon.tech/dayform"
            "?sslmode=require&options=endpoint%3Dep-winter-poetry-bf8n8w98"
        )
        with pytest.raises(ValueError, match="conflicts with Neon hostname endpoint") as opt_exc:
            normalize_asyncpg_database_url(conflicting_options)
        assert "S3cr3t!" not in str(opt_exc.value)

        direct_with_pooler_option = (
            "postgresql://dayform_owner:S3cr3t!"
            "@ep-falling-scene-bf0mh998.c-5.us-west-2.aws.neon.tech/dayform"
            "?sslmode=require&options=endpoint%3Dep-falling-scene-bf0mh998-pooler"
        )
        with pytest.raises(ValueError, match="must not specify a '-pooler' endpoint in options"):
            normalize_asyncpg_database_url(direct_with_pooler_option)

        local_with_neon_option = (
            "postgresql://dayform:dayform@localhost:5432/dayform_test"
            "?options=endpoint%3Dep-winter-poetry-bf8n8w98"
        )
        with pytest.raises(ValueError, match="only supported for Neon PostgreSQL hosts"):
            normalize_asyncpg_database_url(local_with_neon_option)

    def test_rejects_mismatched_neon_endpoints_even_with_identical_database_name(self) -> None:
        prod_pooled = (
            "postgresql://dayform_owner:Sup3rS3cret!"
            "@ep-winter-poetry-bf8n8w98-pooler.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
        )
        test_direct = (
            "postgresql://dayform_owner:Sup3rS3cret!"
            "@ep-falling-scene-bf0mh998.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
        )
        with pytest.raises(ValueError, match="same Neon endpoint") as exc_info:
            derive_direct_database_url(prod_pooled, test_direct)
        assert "Sup3rS3cret!" not in str(exc_info.value)

        with pytest.raises(ValidationError, match="same Neon endpoint"):
            Settings(
                secret_key="unit-test-secret",
                database_url=test_direct.replace("bf0mh998.", "bf0mh998-pooler."),
                direct_database_url=prod_pooled.replace("-pooler.", "."),
            )

    def test_rejects_mixed_neon_and_non_neon_direct_urls(self) -> None:
        neon_pooled = (
            "postgresql://dayform_owner:secret"
            "@ep-winter-poetry-bf8n8w98-pooler.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
        )
        with pytest.raises(ValueError, match="must target a Neon endpoint"):
            derive_direct_database_url(
                neon_pooled,
                "postgresql://dayform:dayform@localhost:5432/dayform",
            )
        with pytest.raises(ValueError, match="must not target a Neon endpoint"):
            derive_direct_database_url(
                "postgresql://dayform:dayform@db.internal.example:5432/dayform",
                "postgresql://dayform_owner:secret@ep-winter-poetry-bf8n8w98.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require",
            )

    def test_preserves_local_postgresql_direct_url_compatibility(self) -> None:
        local_primary = "postgresql://dayform:dayform@localhost:5432/dayform_test"
        local_direct = "postgresql://dayform:dayform@127.0.0.1:5432/dayform_test"
        assert (
            derive_direct_database_url(local_primary, local_direct)
            == "postgresql+asyncpg://dayform:dayform@127.0.0.1:5432/dayform_test"
        )
        with pytest.raises(ValueError, match="Database URL is malformed|Unsupported database URL"):
            derive_direct_database_url(local_primary, "not-a-valid-url")

    def test_settings_rejects_mismatched_database_name_between_primary_and_direct(self) -> None:
        with pytest.raises(
            ValidationError, match="DIRECT_DATABASE_URL must target the same database name"
        ):
            Settings(
                secret_key="unit-test-secret",
                database_url=(
                    "postgresql://neondb_owner:secret"
                    "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require"
                ),
                direct_database_url=(
                    "postgresql://neondb_owner:secret"
                    "@ep-cool-rain-123456.us-west-2.aws.neon.tech/wrong_db?sslmode=require"
                ),
            )

    def test_local_test_database_url_ignores_remote_neon_direct_database_url(self) -> None:
        settings = Settings(
            secret_key="unit-test-secret",
            database_url="postgresql+asyncpg://dayform:dayform@localhost:5432/careeros_alembic_migration_test",
            direct_database_url=(
                "postgresql://neondb_owner:secret"
                "@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?sslmode=require"
            ),
        )
        assert (
            settings.migration_database_url
            == "postgresql+asyncpg://dayform:dayform@localhost:5432/careeros_alembic_migration_test"
        )

    def test_settings_treats_blank_direct_database_url_as_none_and_derives_direct(self) -> None:
        settings = Settings(
            secret_key="unit-test-secret",
            database_url=(
                "postgresql://neondb_owner:secret"
                "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require"
            ),
            direct_database_url="   ",
        )
        assert settings.direct_database_url is None
        assert settings.migration_database_url == (
            "postgresql+asyncpg://neondb_owner:secret"
            "@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?ssl=require"
        )

    def test_settings_rejects_pooler_endpoint_in_direct_database_url(self) -> None:
        with pytest.raises(ValidationError, match="DIRECT_DATABASE_URL must point to a direct"):
            Settings(
                secret_key="unit-test-secret",
                database_url=(
                    "postgresql://neondb_owner:secret"
                    "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require"
                ),
                direct_database_url=(
                    "postgresql://neondb_owner:secret"
                    "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb?sslmode=require"
                ),
            )

    def test_alembic_config_set_main_option_roundtrips_percent_encoded_passwords(self) -> None:
        url = normalize_asyncpg_database_url(
            "postgresql://neondb_owner:Abc%40123%23xyz"
            "@ep-cool-rain-123456.us-west-2.aws.neon.tech/neondb?sslmode=require"
        )
        parser = configparser.ConfigParser()
        parser.add_section("alembic")
        parser.set("alembic", "sqlalchemy.url", url.replace("%", "%%"))
        assert parser.get("alembic", "sqlalchemy.url") == url

    def test_create_db_engine_preserves_pre_ping_and_recycles_for_scale_to_zero(self) -> None:
        from app.infrastructure.db.session import create_db_engine

        settings = Settings(
            secret_key="unit-test-secret",
            debug=False,
            database_url=(
                "postgresql://neondb_owner:secret"
                "@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb"
                "?sslmode=require&channel_binding=require"
            ),
        )
        fake_engine = MagicMock()
        with patch(
            "app.infrastructure.db.session.create_async_engine", return_value=fake_engine
        ) as mock_create_engine:
            engine = create_db_engine(settings)

        assert engine is fake_engine
        mock_create_engine.assert_called_once_with(
            "postgresql+asyncpg://neondb_owner:secret@ep-cool-rain-123456-pooler.us-west-2.aws.neon.tech/neondb",
            echo=False,
            pool_pre_ping=True,
            pool_recycle=240,
            connect_args={
                "ssl": "require",
                "prepared_statement_cache_size": 0,
                "statement_cache_size": 0,
            },
        )


class TestProductionDatabaseConfigurationGuard:
    @pytest.mark.parametrize(
        ("local_host_expr", "expected_host"),
        [
            ("postgres", "postgres"),
            ("POSTGRES", "postgres"),
            ("localhost", "localhost"),
            ("LOCALHOST.", "localhost"),
            ("127.0.0.1", "127.0.0.1"),
            ("[::1]", "::1"),
            ("0.0.0.0", "0.0.0.0"),
        ],
    )
    def test_production_rejects_local_database_hosts_without_leaking_credentials(
        self,
        local_host_expr: str,
        expected_host: str,
    ) -> None:
        secret = "ProdGuardSecretPass88!"
        with pytest.raises(
            ValidationError,
            match=r"DATABASE_URL must not target a local database host",
        ) as exc_info:
            Settings(
                secret_key="prod-secret-key",
                environment=Environment.PRODUCTION,
                database_url=f"postgresql://dayform:{secret}@{local_host_expr}:5432/dayform",
                _env_file=None,
            )
        error_text = str(exc_info.value)
        assert expected_host in error_text
        assert secret not in error_text

    def test_production_rejects_missing_database_url_default_fallback_even_with_neon_direct_url(
        self,
        monkeypatch: pytest.MonkeyPatch,
    ) -> None:
        monkeypatch.delenv("DATABASE_URL", raising=False)
        monkeypatch.delenv("DIRECT_DATABASE_URL", raising=False)

        with pytest.raises(
            ValidationError,
            match=r"DATABASE_URL must not target a local database host \('postgres'\)",
        ):
            Settings(
                secret_key="prod-secret-key",
                environment="production",
                _env_file=None,
            )

        # Must also refuse to fall back or silently ignore DIRECT_DATABASE_URL when DATABASE_URL is omitted.
        with pytest.raises(
            ValidationError,
            match=r"DATABASE_URL must not target a local database host \('postgres'\)",
        ):
            Settings(
                secret_key="prod-secret-key",
                environment="production",
                direct_database_url=(
                    "postgresql://dayform_owner:secret"
                    "@ep-winter-poetry-bf8n8w98.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
                ),
                _env_file=None,
            )

    @pytest.mark.parametrize("local_host", ["postgres", "localhost", "127.0.0.1", "[::1]"])
    def test_production_rejects_local_direct_database_url_even_when_primary_is_remote(
        self,
        local_host: str,
    ) -> None:
        secret = "DirectLocalSecret77!"
        with pytest.raises(
            ValidationError,
            match=r"DIRECT_DATABASE_URL must not target a local database host",
        ) as exc_info:
            Settings(
                secret_key="prod-secret-key",
                environment=Environment.PRODUCTION,
                database_url="postgresql://dayform:remote_secret@db.prod.internal:5432/dayform?sslmode=require",
                direct_database_url=f"postgresql://dayform:{secret}@{local_host}:5432/dayform",
                _env_file=None,
            )
        assert secret not in str(exc_info.value)

    def test_production_accepts_explicit_neon_pooled_and_direct_endpoints(self) -> None:
        settings = Settings(
            secret_key="prod-secret-key",
            environment=Environment.PRODUCTION,
            database_url=(
                "postgresql://dayform_owner:secret"
                "@ep-winter-poetry-bf8n8w98-pooler.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
            ),
            direct_database_url=(
                "postgresql://dayform_owner:secret"
                "@ep-winter-poetry-bf8n8w98.c-5.us-west-2.aws.neon.tech/dayform?sslmode=require"
            ),
            _env_file=None,
        )
        assert settings.is_production is True
        assert is_neon_pooler_url(settings.database_url) is True
        assert is_neon_pooler_url(settings.migration_database_url) is False

    @pytest.mark.parametrize("non_prod_env", [Environment.DEVELOPMENT, Environment.TESTING])
    @pytest.mark.parametrize("local_host", ["postgres", "localhost", "127.0.0.1"])
    def test_development_and_testing_preserve_local_database_hosts(
        self,
        non_prod_env: Environment,
        local_host: str,
    ) -> None:
        settings = Settings(
            secret_key="dev-or-test-secret",
            environment=non_prod_env,
            database_url=f"postgresql+asyncpg://dayform:dayform@{local_host}:5432/dayform_test",
            _env_file=None,
        )
        assert settings.environment is non_prod_env
        assert local_host in settings.database_url
