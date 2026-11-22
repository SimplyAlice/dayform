"""Strict transient-tolerant Alembic migration runner for container/Render startup.

Retries ``alembic upgrade head`` with bounded exponential backoff when
serverless PostgreSQL computes (such as Neon Free after scale-to-zero) are still
waking up or network/DNS resolution is briefly unavailable. Non-transient SQL
or configuration errors fail immediately without pointless retries, and exhausted
retries always exit non-zero so the application never starts unmigrated.
"""

from __future__ import annotations

import argparse
import subprocess
import sys
import time
from collections.abc import Sequence
from pathlib import Path

_PERMANENT_ERROR_MARKERS: tuple[str, ...] = (
    # TLS / certificate verification failures
    "certificate verify failed",
    "sslcertverificationerror",
    "certificate_verify_failed",
    "self-signed certificate",
    "unknown ca",
    "wrong version number",
    "failed to load ssl ca certificate",
    # Authentication / invalid DB / URL configuration failures
    "invalidpassworderror",
    "password authentication failed",
    "28p01",
    "28000",
    "invalidcatalognameerror",
    "3d000",
    "unsupported database url",
    "database url must",
    "database url is malformed",
    "invalid timeout=",
    "invalid command_timeout=",
    "invalid sslmode=",
    "invalid ssl=",
    "invalid channel_binding=",
    "require tls",
    "conflicting ssl",
    "direct_database_url must",
    # Schema / Alembic errors
    "alembic.util.exc.commanderror",
    "alembic.util.commanderror",
    "can't locate revision",
    "programmingerror",
    "syntaxerror",
    "duplicatecolumn",
    "duplicatetable",
    "undefinedtable",
    "undefinedcolumn",
)

_TRANSIENT_ERROR_MARKERS: tuple[str, ...] = (
    # OS / socket connectivity failures
    "connectionrefusederror",
    "connection refused",
    "connectionreseterror",
    "connection reset by peer",
    "connection reset",
    "connectionabortederror",
    "brokenpipeerror",
    "timeouterror",
    "migration timed out",
    "timed out",
    "connect timeout",
    "read timeout",
    "operation timed out",
    "socket.gaierror",
    "temporary failure in name resolution",
    "name or service not known",
    "nodename nor servname provided",
    "getaddrinfo failed",
    "network is unreachable",
    "no route to host",
    "could not connect to server",
    "could not connect",
    # asyncpg / PostgreSQL transient connection & wake-up SQLSTATEs
    "connectiondoesnotexisterror",
    "connection was closed in the middle of operation",
    "server closed the connection",
    "cannotconnectnowerror",
    "the database system is starting up",
    "cannot connect now",
    "57p03",
    "adminshutdownerror",
    "57p01",
    "crashshutdownerror",
    "57p02",
    "toomanyconnectionserror",
    "too many clients",
    "53300",
    "connectionfailureerror",
    "08006",
    "08001",
    "08004",
    "08000",
    # Neon serverless wake-up messages
    "endpoint is starting",
    "compute is starting",
    "connection is starting",
)


def is_transient_migration_error(output: str) -> bool:
    """Return True when migration failure output indicates transient DB wake-up or connectivity."""
    lowered = (output or "").lower()
    if any(marker in lowered for marker in _PERMANENT_ERROR_MARKERS):
        return False
    if "ssl" in lowered and any(
        ssl_transient in lowered
        for ssl_transient in (
            "unexpected eof",
            "eof occurred in violation of protocol",
            "handshake operation timed out",
            "timed out",
        )
    ):
        return True
    return any(marker in lowered for marker in _TRANSIENT_ERROR_MARKERS)


def _resolve_alembic_cwd() -> Path:
    """Locate the directory containing ``alembic.ini`` (repo root vs ``backend/``)."""
    cwd = Path.cwd()
    if (cwd / "alembic.ini").is_file():
        return cwd
    if (cwd / "backend" / "alembic.ini").is_file():
        return cwd / "backend"
    return Path(__file__).resolve().parents[3]


def run_migrations_with_retry(
    *,
    max_attempts: int = 5,
    base_delay: float = 2.0,
    max_delay: float = 15.0,
) -> int:
    """Run ``alembic upgrade head`` with bounded retries on transient connectivity errors."""
    attempts = max(1, max_attempts)
    alembic_dir = _resolve_alembic_cwd()

    for attempt in range(1, attempts + 1):
        try:
            proc = subprocess.run(
                [sys.executable, "-m", "alembic", "upgrade", "head"],
                cwd=str(alembic_dir),
                capture_output=True,
                text=True,
                timeout=120,
                check=False,
            )
            returncode = proc.returncode
            stdout = proc.stdout or ""
            stderr = proc.stderr or ""
        except subprocess.TimeoutExpired as exc:
            returncode = 1
            stdout = exc.stdout.decode() if isinstance(exc.stdout, bytes) else (exc.stdout or "")
            stderr = f"Migration timed out after {exc.timeout}s"

        if returncode == 0:
            if stdout:
                print(stdout, end="")
            if stderr:
                print(stderr, file=sys.stderr, end="")
            return 0

        transient = is_transient_migration_error(f"{stdout}\n{stderr}")
        if not transient:
            if stdout:
                print(stdout, end="")
            if stderr:
                print(stderr, file=sys.stderr, end="")
            print(
                f"[migrate] Non-transient migration error on attempt {attempt}/{attempts}; aborting.",
                file=sys.stderr,
            )
            return returncode

        if attempt < attempts:
            delay = min(max_delay, base_delay * (2 ** (attempt - 1)))
            print(
                f"[migrate] Transient DB connection error on attempt {attempt}/{attempts}; "
                f"retrying in {delay:.1f}s...",
                file=sys.stderr,
            )
            time.sleep(delay)
        else:
            if stdout:
                print(stdout, end="")
            if stderr:
                print(stderr, file=sys.stderr, end="")
            print(
                f"[migrate] ERROR: Database unavailable after {attempts} attempts.",
                file=sys.stderr,
            )
            return returncode

    return 1


def main(argv: Sequence[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Run Alembic migrations with bounded transient DB wake-up retries."
    )
    parser.add_argument("--max-attempts", type=int, default=5)
    parser.add_argument("--base-delay", type=float, default=2.0)
    args = parser.parse_args(argv)
    return run_migrations_with_retry(
        max_attempts=args.max_attempts,
        base_delay=args.base_delay,
    )


if __name__ == "__main__":
    raise SystemExit(main())
