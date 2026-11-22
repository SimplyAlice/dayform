"""Unit tests for the strict transient-tolerant startup migration runner."""

from __future__ import annotations

import subprocess
from unittest.mock import MagicMock, patch

import pytest

from app.infrastructure.db.migrate import (
    is_transient_migration_error,
    main,
    run_migrations_with_retry,
)


@pytest.mark.parametrize(
    "stderr",
    [
        "ConnectionRefusedError: [Errno 111] Connection refused",
        "socket.gaierror: [Errno -3] Temporary failure in name resolution",
        "FATAL: the database system is starting up (57P03)",
        "asyncpg.exceptions.CannotConnectNowError: cannot connect now",
        "asyncpg.exceptions.ConnectionDoesNotExistError: connection was closed in the middle of operation",
        "asyncpg.exceptions.TooManyConnectionsError: sorry, too many clients already (53300)",
        "asyncpg.exceptions.ConnectionFailureError: SQLSTATE 08006",
        "ERROR: endpoint is starting, please wait",
        "ssl.SSLError: unexpected eof while reading",
        "ssl.SSLError: The handshake operation timed out",
        "TimeoutError: connection timed out",
    ],
)
def test_is_transient_migration_error_accepts_genuine_transient_failures(stderr: str) -> None:
    assert is_transient_migration_error(stderr) is True


@pytest.mark.parametrize(
    "stderr",
    [
        "ssl.SSLCertVerificationError: [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed (handshake)",
        "ssl.SSLError: self-signed certificate in certificate chain",
        "ValueError: Invalid timeout='abc' in database URL; expected a positive number.",
        "ValueError: Failed to load SSL CA certificate from sslrootcert='/missing.crt'",
        "ValueError: DIRECT_DATABASE_URL must point to a direct (unpooled) PostgreSQL endpoint",
        "asyncpg.exceptions.InvalidPasswordError: password authentication failed for user 'dayform' (28P01)",
        "asyncpg.exceptions.InvalidCatalogNameError: database 'missing_db' does not exist (3D000)",
        "alembic.util.exc.CommandError: Can't locate revision identified by 'bad'",
        "sqlalchemy.exc.ProgrammingError: column \"timeout\" of relation \"plans\" already exists",
    ],
)
def test_is_transient_migration_error_rejects_permanent_tls_config_auth_and_schema_errors(
    stderr: str,
) -> None:
    assert is_transient_migration_error(stderr) is False


def test_run_migrations_retries_transient_error_and_succeeds() -> None:
    failed = MagicMock(returncode=1, stdout="", stderr="Connection timed out")
    succeeded = MagicMock(returncode=0, stdout="Running upgrade -> 8e5f2a1b9c3d", stderr="")

    with (
        patch("app.infrastructure.db.migrate.subprocess.run", side_effect=[failed, succeeded]) as mock_run,
        patch("app.infrastructure.db.migrate.time.sleep") as mock_sleep,
    ):
        rc = run_migrations_with_retry(max_attempts=3, base_delay=2.0)

    assert rc == 0
    assert mock_run.call_count == 2
    mock_sleep.assert_called_once_with(2.0)


def test_run_migrations_exits_nonzero_with_exponential_backoff_when_exhausted() -> None:
    timeout_exc = subprocess.TimeoutExpired(cmd="alembic", timeout=120)

    with (
        patch(
            "app.infrastructure.db.migrate.subprocess.run",
            side_effect=[timeout_exc, timeout_exc, timeout_exc],
        ) as mock_run,
        patch("app.infrastructure.db.migrate.time.sleep") as mock_sleep,
    ):
        rc = main(["--max-attempts", "3", "--base-delay", "2.0"])

    assert rc == 1
    assert mock_run.call_count == 3
    assert [call.args[0] for call in mock_sleep.call_args_list] == [2.0, 4.0]


@pytest.mark.parametrize(
    "permanent_stderr",
    [
        "ssl.SSLCertVerificationError: [SSL: CERTIFICATE_VERIFY_FAILED] certificate verify failed (handshake)",
        "ValueError: Invalid timeout='abc' in database URL",
        "sqlalchemy.exc.ProgrammingError: column \"timeout\" already exists",
    ],
)
def test_run_migrations_fails_fast_without_retry_on_permanent_errors(permanent_stderr: str) -> None:
    perm_err = MagicMock(returncode=2, stdout="", stderr=permanent_stderr)

    with (
        patch("app.infrastructure.db.migrate.subprocess.run", return_value=perm_err) as mock_run,
        patch("app.infrastructure.db.migrate.time.sleep") as mock_sleep,
    ):
        rc = run_migrations_with_retry(max_attempts=4, base_delay=2.0)

    assert rc == 2
    assert mock_run.call_count == 1
    mock_sleep.assert_not_called()


def test_best_effort_flag_is_not_supported() -> None:
    with pytest.raises(SystemExit) as exc_info:
        main(["--best-effort"])
    assert exc_info.value.code != 0
