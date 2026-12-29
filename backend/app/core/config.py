"""Application configuration.

Centralizes all environment-driven configuration behind a single, typed
`Settings` object, loaded once via `get_settings()` (cached with
`lru_cache` so it's cheap to depend on from anywhere, including FastAPI's
dependency-injection system).

Design notes
------------
- Values are read from environment variables (and a local `.env` file in
  development) via `pydantic-settings`. Nothing here should ever contain a
  real secret — see `.env.example` at the repo root for the documented set
  of variables, all with placeholder values.
- `Environment` distinguishes development / testing / production so that
  behavior that must differ (e.g. whether interactive API docs are
  exposed) is driven by one explicit field, not scattered `if DEBUG`
  checks.
- This module has no FastAPI or SQLAlchemy imports — it is pure
  configuration and safe to import from any layer.
"""

from __future__ import annotations

import re
import ssl
import urllib.parse
from dataclasses import dataclass
from enum import StrEnum
from functools import lru_cache

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_NEON_DOMAIN_SUFFIX = ".neon.tech"
_NEON_POOLER_LABEL_SUFFIX = "-pooler"
_LOCAL_DB_HOSTS = frozenset({"localhost", "127.0.0.1", "::1", "postgres"})
_PRODUCTION_FORBIDDEN_LOCAL_DB_HOSTS = _LOCAL_DB_HOSTS | frozenset({"0.0.0.0"})
_DNS_LABEL_RE = re.compile(r"^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$")
_OPTIONS_ENDPOINT_RE = re.compile(r"(?:^|\s|--)endpoint=([^\s]*)", re.IGNORECASE)

_VALID_SSLMODES = frozenset({"disable", "allow", "prefer", "require", "verify-ca", "verify-full"})
_SSL_BOOLEAN_ALIASES: dict[str, str] = {
    "true": "verify-full",
    "1": "verify-full",
    "false": "disable",
    "0": "disable",
}
_WEAK_SSLMODES = frozenset({"disable", "allow", "prefer"})
_VALID_CHANNEL_BINDINGS = frozenset({"disable", "prefer", "require"})
_VALID_TARGET_SESSION_ATTRS = frozenset(
    {"any", "read-write", "read-only", "primary", "standby", "prefer-standby"}
)
_VALID_GSSLIBS = frozenset({"gssapi", "sspi"})
_ALLOWED_QUERY_KEYS = frozenset(
    {
        "sslmode",
        "ssl",
        "channel_binding",
        "sslrootcert",
        "application_name",
        "options",
        "target_session_attrs",
        "prepared_statement_cache_size",
        "statement_cache_size",
        "command_timeout",
        "timeout",
        "krbsrvname",
        "gsslib",
        "passfile",
    }
)


@dataclass(frozen=True, slots=True)
class AsyncpgConnectionConfig:
    """Validated SQLAlchemy+asyncpg URL and driver `connect_args`."""

    sqlalchemy_url: str
    connect_args: dict[str, object]
    ssl_mode: str | None
    is_neon: bool
    is_pooled: bool


@dataclass(frozen=True, slots=True)
class _ParsedPostgresUrl:
    netloc: str
    hostname: str
    path: str
    fragment: str
    ssl_mode: str | None
    sslrootcert: str | None
    extra_params: tuple[tuple[str, str], ...]
    is_neon: bool
    is_pooled: bool


def is_neon_host(hostname: str | None) -> bool:
    """Return True when `hostname` belongs to Neon (`*.neon.tech`)."""
    if not hostname:
        return False
    normalized = hostname.lower().rstrip(".")
    return normalized == "neon.tech" or normalized.endswith(_NEON_DOMAIN_SUFFIX)


def is_neon_pooler_host(hostname: str | None) -> bool:
    """Return True when `hostname` is a Neon PgBouncer `-pooler` endpoint."""
    if not is_neon_host(hostname) or hostname is None or "." not in hostname:
        return False
    first_label = hostname.lower().rstrip(".").split(".", 1)[0]
    return (
        extract_neon_endpoint_id(hostname) is not None
        and first_label.endswith(_NEON_POOLER_LABEL_SUFFIX)
        and len(first_label) > len(_NEON_POOLER_LABEL_SUFFIX)
    )


def extract_neon_endpoint_id(hostname: str | None) -> str | None:
    """Return the normalized Neon endpoint ID (without `-pooler`) or ``None``.

    Validates that ``hostname`` has full Neon endpoint subdomain structure
    (at least 4 DNS labels ending in ``.neon.tech`` with valid labels and no
    duplicate ``-pooler`` suffixes), returning ``None`` for bare ``neon.tech``
    or non-endpoint hosts such as ``console.neon.tech``.
    """
    if not hostname or not is_neon_host(hostname):
        return None
    cleaned = hostname.lower().rstrip(".")
    labels = cleaned.split(".")
    if len(labels) < 4 or labels[-2:] != ["neon", "tech"]:
        return None
    if any(not _DNS_LABEL_RE.match(label) for label in labels):
        return None
    first_label = labels[0]
    if first_label.endswith(_NEON_POOLER_LABEL_SUFFIX):
        stripped = first_label[: -len(_NEON_POOLER_LABEL_SUFFIX)]
        if (
            not stripped
            or stripped.endswith(_NEON_POOLER_LABEL_SUFFIX)
            or not _DNS_LABEL_RE.match(stripped)
        ):
            return None
        return stripped
    return first_label


def normalize_neon_host(hostname: str | None) -> str | None:
    """Return the lowercased direct Neon hostname (stripping `-pooler`), or ``None``."""
    endpoint_id = extract_neon_endpoint_id(hostname)
    if not endpoint_id or hostname is None:
        return None
    cleaned = hostname.lower().rstrip(".")
    _, rest = cleaned.split(".", 1)
    return f"{endpoint_id}.{rest}"


def is_neon_pooler_url(database_url: str) -> bool:
    """Return True when `database_url` targets a Neon `-pooler` hostname."""
    normalized = normalize_asyncpg_database_url(database_url)
    hostname = urllib.parse.urlsplit(normalized).hostname
    return is_neon_pooler_host(hostname)


def _canonicalize_ssl_param(raw_value: str, *, param_name: str) -> str:
    lowered = raw_value.strip().lower()
    if param_name == "ssl" and lowered in _SSL_BOOLEAN_ALIASES:
        return _SSL_BOOLEAN_ALIASES[lowered]
    if lowered in _VALID_SSLMODES:
        return lowered
    allowed = sorted(_VALID_SSLMODES | (set(_SSL_BOOLEAN_ALIASES) if param_name == "ssl" else set()))
    msg = f"Invalid {param_name}={raw_value!r} in database URL; expected one of {allowed}."
    raise ValueError(msg)


def _parse_non_negative_int(raw_value: str, *, param_name: str) -> int:
    try:
        parsed_int = int(raw_value)
    except ValueError:
        msg = f"Invalid {param_name}={raw_value!r} in database URL; expected a non-negative integer."
        raise ValueError(msg) from None
    if parsed_int < 0:
        msg = f"Invalid {param_name}={raw_value!r} in database URL; expected a non-negative integer."
        raise ValueError(msg)
    return parsed_int


def _parse_positive_float(raw_value: str, *, param_name: str) -> float:
    try:
        parsed_float = float(raw_value)
    except ValueError:
        msg = f"Invalid {param_name}={raw_value!r} in database URL; expected a positive number."
        raise ValueError(msg) from None
    if parsed_float <= 0:
        msg = f"Invalid {param_name}={raw_value!r} in database URL; expected a positive number."
        raise ValueError(msg)
    return parsed_float


def _validate_options_endpoint(
    raw_val: str,
    *,
    hostname: str,
    neon_host: bool,
    pooled_host: bool,
) -> None:
    matches = _OPTIONS_ENDPOINT_RE.findall(raw_val)
    if not matches:
        return

    normalized_endpoints: set[str] = set()
    any_has_pooler = False
    for match in matches:
        token = match.strip().lower()
        if not token:
            msg = "Database URL options endpoint parameter must not be empty."
            raise ValueError(msg)
        if token.endswith(_NEON_POOLER_LABEL_SUFFIX):
            any_has_pooler = True
            norm = token[: -len(_NEON_POOLER_LABEL_SUFFIX)]
            if not norm or norm.endswith(_NEON_POOLER_LABEL_SUFFIX) or not _DNS_LABEL_RE.match(norm):
                msg = "Invalid endpoint identifier in database URL options parameter."
                raise ValueError(msg)
        else:
            norm = token
            if not _DNS_LABEL_RE.match(norm):
                msg = "Invalid endpoint identifier in database URL options parameter."
                raise ValueError(msg)
        normalized_endpoints.add(norm)

    if not neon_host:
        msg = "Database URL options endpoint parameter is only supported for Neon PostgreSQL hosts."
        raise ValueError(msg)

    if len(normalized_endpoints) > 1:
        msg = "Conflicting endpoint values in database URL options parameter."
        raise ValueError(msg)

    option_endpoint = next(iter(normalized_endpoints))
    host_endpoint = extract_neon_endpoint_id(hostname)
    if option_endpoint != host_endpoint:
        msg = (
            f"Database URL options endpoint {option_endpoint!r} conflicts with Neon "
            f"hostname endpoint {host_endpoint!r}."
        )
        raise ValueError(msg)

    if not pooled_host and any_has_pooler:
        msg = "Direct Neon PostgreSQL URL must not specify a '-pooler' endpoint in options."
        raise ValueError(msg)


def _parse_and_validate_postgres_url(raw_url: str) -> _ParsedPostgresUrl:
    value = raw_url.strip()
    if not value:
        msg = "Database URL must not be empty."
        raise ValueError(msg)

    scheme_part, sep, remainder = value.partition("://")
    lowered_scheme = scheme_part.lower() if sep else ""
    if lowered_scheme in {"postgres", "postgresql", "postgresql+asyncpg"}:
        scheme_normalized = f"postgresql+asyncpg://{remainder}"
    else:
        scheme = scheme_part if sep else "<missing>"
        msg = (
            f"Unsupported database URL scheme {scheme!r}; "
            "expected 'postgresql://', 'postgres://', or 'postgresql+asyncpg://'."
        )
        raise ValueError(msg)

    try:
        parsed = urllib.parse.urlsplit(scheme_normalized)
    except ValueError:
        msg = "Database URL is malformed (ensure special characters in credentials are URL-encoded)."
        raise ValueError(msg) from None

    hostname = parsed.hostname
    if not hostname:
        msg = "Database URL must include a hostname."
        raise ValueError(msg)

    try:
        _ = parsed.port
    except ValueError:
        msg = "Database URL contains an invalid port."
        raise ValueError(msg) from None

    db_name = parsed.path.lstrip("/")
    if not db_name or "/" in db_name:
        msg = "Database URL must include a valid database name."
        raise ValueError(msg)

    neon_host = is_neon_host(hostname)
    if neon_host and extract_neon_endpoint_id(hostname) is None:
        msg = "Neon PostgreSQL URL hostname must include a valid Neon endpoint subdomain."
        raise ValueError(msg)
    pooled_host = is_neon_pooler_host(hostname)

    if neon_host and (not parsed.username or not parsed.password):
        msg = "Neon PostgreSQL connection URL must include both username and password."
        raise ValueError(msg)

    raw_pairs = urllib.parse.parse_qsl(parsed.query, keep_blank_values=True)
    seen_keys: set[str] = set()
    params: dict[str, str] = {}
    for raw_key, val in raw_pairs:
        key = raw_key.strip().lower()
        if key not in _ALLOWED_QUERY_KEYS:
            msg = f"Unsupported PostgreSQL/asyncpg query parameter {raw_key!r} in database URL."
            raise ValueError(msg)
        if key in seen_keys:
            msg = f"Duplicate query parameter {key!r} in database URL."
            raise ValueError(msg)
        seen_keys.add(key)
        params[key] = val

    sslmode_val = (
        _canonicalize_ssl_param(params["sslmode"], param_name="sslmode") if "sslmode" in params else None
    )
    ssl_val = _canonicalize_ssl_param(params["ssl"], param_name="ssl") if "ssl" in params else None
    if sslmode_val is not None and ssl_val is not None and sslmode_val != ssl_val:
        msg = f"Conflicting SSL parameters in database URL: sslmode={sslmode_val!r} vs ssl={ssl_val!r}."
        raise ValueError(msg)

    effective_ssl_mode: str | None = sslmode_val or ssl_val

    channel_binding: str | None = None
    if "channel_binding" in params:
        cb_val = params["channel_binding"].strip().lower()
        if cb_val not in _VALID_CHANNEL_BINDINGS:
            msg = (
                f"Invalid channel_binding={params['channel_binding']!r} in database URL; "
                f"expected one of {sorted(_VALID_CHANNEL_BINDINGS)}."
            )
            raise ValueError(msg)
        channel_binding = cb_val

    sslrootcert: str | None = None
    if "sslrootcert" in params:
        cert_val = params["sslrootcert"].strip()
        if not cert_val:
            msg = "sslrootcert query parameter in database URL must not be empty."
            raise ValueError(msg)
        sslrootcert = cert_val

    # Evaluate sslrootcert before host-level defaults so `?sslrootcert=system`
    # without an explicit sslmode upgrades to `verify-full` (per PostgreSQL 16
    # libpq semantics) rather than stopping at `require`.
    if sslrootcert is not None:
        if effective_ssl_mode in _WEAK_SSLMODES:
            msg = (
                "sslrootcert requires TLS (sslmode of 'require', 'verify-ca', or 'verify-full'), "
                f"got {effective_ssl_mode!r}."
            )
            raise ValueError(msg)
        if effective_ssl_mode is None:
            effective_ssl_mode = "verify-full"
        if sslrootcert.lower() == "system" and effective_ssl_mode != "verify-full":
            msg = f"sslrootcert='system' requires sslmode='verify-full', got {effective_ssl_mode!r}."
            raise ValueError(msg)
        if sslrootcert.lower() == "system":
            sslrootcert = "system"

    if neon_host:
        if effective_ssl_mode is None:
            effective_ssl_mode = "require"
        elif effective_ssl_mode in _WEAK_SSLMODES:
            msg = (
                "Neon PostgreSQL connections require TLS (sslmode of 'require', 'verify-ca', "
                f"or 'verify-full'), got {effective_ssl_mode!r}."
            )
            raise ValueError(msg)

    if channel_binding == "require":
        if effective_ssl_mode is None:
            effective_ssl_mode = "require"
        elif effective_ssl_mode in _WEAK_SSLMODES:
            msg = (
                "channel_binding='require' requires TLS (sslmode of 'require', 'verify-ca', "
                f"or 'verify-full'), got {effective_ssl_mode!r}."
            )
            raise ValueError(msg)

    extra_items: list[tuple[str, str]] = []
    for key in (
        "application_name",
        "options",
        "target_session_attrs",
        "prepared_statement_cache_size",
        "statement_cache_size",
        "command_timeout",
        "timeout",
        "krbsrvname",
        "gsslib",
        "passfile",
    ):
        if key not in params:
            continue
        raw_val = params[key].strip()
        if key in {"application_name", "options", "krbsrvname", "passfile"}:
            if not raw_val:
                msg = f"Query parameter {key!r} in database URL must not be empty."
                raise ValueError(msg)
            if key == "options":
                _validate_options_endpoint(
                    raw_val,
                    hostname=hostname,
                    neon_host=neon_host,
                    pooled_host=pooled_host,
                )
            extra_items.append((key, raw_val))
        elif key == "target_session_attrs":
            lowered_tsa = raw_val.lower()
            if lowered_tsa not in _VALID_TARGET_SESSION_ATTRS:
                msg = (
                    f"Invalid target_session_attrs={raw_val!r} in database URL; "
                    f"expected one of {sorted(_VALID_TARGET_SESSION_ATTRS)}."
                )
                raise ValueError(msg)
            extra_items.append((key, lowered_tsa))
        elif key == "gsslib":
            lowered_gss = raw_val.lower()
            if lowered_gss not in _VALID_GSSLIBS:
                msg = f"Invalid gsslib={raw_val!r} in database URL; expected one of {sorted(_VALID_GSSLIBS)}."
                raise ValueError(msg)
            extra_items.append((key, lowered_gss))
        elif key in {"prepared_statement_cache_size", "statement_cache_size"}:
            cache_size = _parse_non_negative_int(raw_val, param_name=key)
            if pooled_host and cache_size > 0:
                msg = f"Neon pooled connections require {key}=0 for PgBouncer compatibility."
                raise ValueError(msg)
            extra_items.append((key, str(cache_size)))
        elif key in {"command_timeout", "timeout"}:
            _ = _parse_positive_float(raw_val, param_name=key)
            extra_items.append((key, raw_val))

    return _ParsedPostgresUrl(
        netloc=parsed.netloc,
        hostname=hostname,
        path=parsed.path,
        fragment=parsed.fragment,
        ssl_mode=effective_ssl_mode,
        sslrootcert=sslrootcert,
        extra_params=tuple(extra_items),
        is_neon=neon_host,
        is_pooled=pooled_host,
    )


def normalize_asyncpg_database_url(raw_url: str) -> str:
    """Validate and normalize a PostgreSQL URL for SQLAlchemy + asyncpg.

    Translates `postgres://` and `postgresql://` schemes to `postgresql+asyncpg://`,
    validates SSL/TLS and `channel_binding` security parameters without blindly
    stripping them, enforces TLS on `*.neon.tech` endpoints, and preserves
    percent-encoded credentials verbatim.
    """
    parsed = _parse_and_validate_postgres_url(raw_url)
    query_items: list[tuple[str, str]] = []
    if parsed.ssl_mode is not None:
        query_items.append(("ssl", parsed.ssl_mode))
    if parsed.sslrootcert is not None:
        query_items.append(("sslrootcert", parsed.sslrootcert))
    query_items.extend(parsed.extra_params)
    query_str = urllib.parse.urlencode(query_items)
    return urllib.parse.urlunsplit(
        ("postgresql+asyncpg", parsed.netloc, parsed.path, query_str, parsed.fragment)
    )


def _rewrite_pooler_endpoint_option(query: str, direct_first_label: str) -> str:
    if not query or "options=" not in query:
        return query
    pairs = urllib.parse.parse_qsl(query, keep_blank_values=True)
    updated: list[tuple[str, str]] = []
    pooler_token = f"endpoint={direct_first_label}{_NEON_POOLER_LABEL_SUFFIX}"
    direct_token = f"endpoint={direct_first_label}"
    for key, val in pairs:
        if key == "options" and pooler_token in val:
            updated.append((key, val.replace(pooler_token, direct_token)))
        else:
            updated.append((key, val))
    return urllib.parse.urlencode(updated)


def derive_direct_database_url(database_url: str, direct_database_url: str | None = None) -> str:
    """Return the direct (unpooled) database URL for Alembic DDL migrations.

    Uses `direct_database_url` when explicitly configured (rejecting a Neon
    `-pooler` hostname or a mismatched database name to catch misconfiguration
    early, while ignoring a remote `direct_database_url` if `database_url` has
    been overridden to a local test host). Otherwise, if `database_url` targets
    a Neon `-pooler` endpoint, automatically derives the matching direct Neon
    endpoint hostname (`ep-xyz-pooler.*` -> `ep-xyz.*`).
    """
    normalized_primary = normalize_asyncpg_database_url(database_url)
    parsed_primary = urllib.parse.urlsplit(normalized_primary)

    if direct_database_url is not None and direct_database_url.strip():
        normalized_direct = normalize_asyncpg_database_url(direct_database_url)
        if is_neon_pooler_url(normalized_direct):
            msg = (
                "DIRECT_DATABASE_URL must point to a direct (unpooled) PostgreSQL endpoint, "
                "not a Neon '-pooler' endpoint."
            )
            raise ValueError(msg)
        parsed_direct = urllib.parse.urlsplit(normalized_direct)
        primary_host = (parsed_primary.hostname or "").lower()
        if primary_host in _LOCAL_DB_HOSTS and is_neon_host(parsed_direct.hostname):
            return normalized_primary
        if parsed_direct.path != parsed_primary.path:
            msg = "DIRECT_DATABASE_URL must target the same database name as DATABASE_URL."
            raise ValueError(msg)
        primary_is_neon = is_neon_host(parsed_primary.hostname)
        direct_is_neon = is_neon_host(parsed_direct.hostname)
        if primary_is_neon and not direct_is_neon:
            msg = "DIRECT_DATABASE_URL must target a Neon endpoint when DATABASE_URL targets Neon."
            raise ValueError(msg)
        if primary_is_neon and direct_is_neon:
            primary_endpoint = extract_neon_endpoint_id(parsed_primary.hostname)
            direct_endpoint = extract_neon_endpoint_id(parsed_direct.hostname)
            if not primary_endpoint or not direct_endpoint or primary_endpoint != direct_endpoint:
                msg = (
                    "DIRECT_DATABASE_URL must target the same Neon endpoint as DATABASE_URL "
                    f"(got endpoint {direct_endpoint!r} vs {primary_endpoint!r})."
                )
                raise ValueError(msg)
            primary_norm_host = normalize_neon_host(parsed_primary.hostname)
            direct_norm_host = normalize_neon_host(parsed_direct.hostname)
            if not primary_norm_host or not direct_norm_host or primary_norm_host != direct_norm_host:
                msg = (
                    "DIRECT_DATABASE_URL must target the same Neon host as DATABASE_URL "
                    f"(got {direct_norm_host!r} vs {primary_norm_host!r})."
                )
                raise ValueError(msg)
        if not primary_is_neon and direct_is_neon:
            msg = "DIRECT_DATABASE_URL must not target a Neon endpoint when DATABASE_URL is non-Neon."
            raise ValueError(msg)
        return normalized_direct

    if not is_neon_pooler_host(parsed_primary.hostname):
        return normalized_primary

    userinfo, at_sign, hostport = parsed_primary.netloc.rpartition("@")
    host, colon, port = hostport.partition(":")
    first_label, dot, rest = host.partition(".")
    direct_first_label = first_label[: -len(_NEON_POOLER_LABEL_SUFFIX)]
    direct_host = f"{direct_first_label}{dot}{rest}"
    direct_netloc = f"{userinfo}{at_sign}{direct_host}{colon}{port}"
    direct_query = _rewrite_pooler_endpoint_option(parsed_primary.query, direct_first_label)
    return urllib.parse.urlunsplit(
        (
            parsed_primary.scheme,
            direct_netloc,
            parsed_primary.path,
            direct_query,
            parsed_primary.fragment,
        )
    )


def resolve_asyncpg_connect_config(database_url: str) -> AsyncpgConnectionConfig:
    """Resolve a PostgreSQL URL into a clean SQLAlchemy URL and `asyncpg` `connect_args`.

    - Builds an explicit `ssl.SSLContext` backed by the system CA bundle (or custom
      `sslrootcert`) for `verify-full`, `verify-ca`, or custom-CA `require`, avoiding
      `asyncpg`'s hardcoded `~/.postgresql/root.crt` lookup failure in containers.
    - Disables both SQLAlchemy's `prepared_statement_cache_size` and `asyncpg`'s
      `statement_cache_size` when connecting through a Neon `-pooler` (PgBouncer
      transaction-mode) endpoint.
    - Maps `application_name` / `options` into `server_settings` and coerces numeric
      `asyncpg` arguments so `PGDialect_asyncpg` never forwards unsupported string
      query parameters to `asyncpg.connect()`.
    """
    parsed = _parse_and_validate_postgres_url(database_url)
    connect_args: dict[str, object] = {}

    if parsed.ssl_mode in {"verify-full", "verify-ca"} or (
        parsed.ssl_mode == "require" and parsed.sslrootcert is not None
    ):
        cafile = None if parsed.sslrootcert in (None, "system") else parsed.sslrootcert
        try:
            ssl_ctx = ssl.create_default_context(ssl.Purpose.SERVER_AUTH, cafile=cafile)
        except (OSError, ssl.SSLError) as exc:
            msg = f"Failed to load SSL CA certificate from sslrootcert={cafile!r}: {exc}"
            raise ValueError(msg) from None
        ssl_ctx.minimum_version = ssl.TLSVersion.TLSv1_2
        ssl_ctx.check_hostname = parsed.ssl_mode == "verify-full"
        ssl_ctx.verify_mode = ssl.CERT_REQUIRED
        connect_args["ssl"] = ssl_ctx
    elif parsed.ssl_mode == "disable":
        connect_args["ssl"] = False
    elif parsed.ssl_mode in {"require", "prefer", "allow"}:
        connect_args["ssl"] = parsed.ssl_mode

    if parsed.is_pooled:
        connect_args["prepared_statement_cache_size"] = 0
        connect_args["statement_cache_size"] = 0

    server_settings: dict[str, str] = {}
    for key, val in parsed.extra_params:
        if key in {"application_name", "options"}:
            server_settings[key] = val
        elif key in {"prepared_statement_cache_size", "statement_cache_size"}:
            connect_args[key] = int(val)
        elif key in {"command_timeout", "timeout"}:
            connect_args[key] = float(val)
        else:
            connect_args[key] = val

    if server_settings:
        connect_args["server_settings"] = server_settings

    clean_url = urllib.parse.urlunsplit(
        ("postgresql+asyncpg", parsed.netloc, parsed.path, "", parsed.fragment)
    )
    return AsyncpgConnectionConfig(
        sqlalchemy_url=clean_url,
        connect_args=connect_args,
        ssl_mode=parsed.ssl_mode,
        is_neon=parsed.is_neon,
        is_pooled=parsed.is_pooled,
    )


class Environment(StrEnum):
    """The environment the application is running in.

    Deliberately a closed set of three values (not an arbitrary string) so
    environment-dependent branches in the codebase (e.g. `if settings.environment
    is Environment.PRODUCTION`) are checked by the type system, not by string
    comparison typos.
    """

    DEVELOPMENT = "development"
    TESTING = "testing"
    PRODUCTION = "production"


class Settings(BaseSettings):
    """Typed application settings, sourced from environment variables / `.env`.

    Every field has either a sensible development default or is required
    (no default) when it must be explicitly provided in every environment
    (e.g. `secret_key`).
    """

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # --- Application identity -------------------------------------------------
    project_name: str = "Dayform"
    api_v1_prefix: str = "/api/v1"
    version: str = "0.1.0"

    # --- Environment / debug ---------------------------------------------------
    environment: Environment = Environment.DEVELOPMENT
    debug: bool = False

    # --- Security ----------------------------------------------------------
    # Required so the settings object fails fast in any environment that
    # forgets to set it, rather than silently running with an insecure
    # default. Used for JWT signing (Milestone 7,
    # `app/infrastructure/security/jwt_token_service.py`) — this field
    # existed as a placeholder since Milestone 1 for exactly this purpose.
    secret_key: str = Field(..., description="Used for JWT signing.")
    # Short-lived by design (ADR-0008, Milestone 0): limits the exposure
    # window if an access token is intercepted.
    access_token_expire_minutes: int = 15
    # The refresh token is the only long-lived credential, and it's
    # revocable (see `docs/adr/0015-authentication.md`) — a longer TTL is
    # acceptable because a compromised one can be invalidated without a
    # password reset.
    refresh_token_expire_days: int = 30

    # --- Database ------------------------------------------------------------
    database_url: str = Field(
        default="postgresql+asyncpg://dayform:dayform@postgres:5432/dayform",
        description="Async SQLAlchemy connection string.",
    )
    direct_database_url: str | None = Field(
        default=None,
        description="Optional direct (unpooled) PostgreSQL URL used by Alembic migrations.",
    )
    db_pool_recycle_seconds: int = Field(
        default=240,
        ge=30,
        description=(
            "Seconds before pooled DB connections are recycled (kept below Neon Free's "
            "~300s idle scale-to-zero threshold)."
        ),
    )
    db_readiness_timeout_seconds: float = Field(
        default=8.0,
        ge=1.0,
        le=30.0,
        description=(
            "Timeout in seconds for /api/v1/health/ready PostgreSQL connectivity "
            "and Alembic head verification."
        ),
    )

    @field_validator("db_readiness_timeout_seconds", mode="before")
    @classmethod
    def _reject_bool_readiness_timeout(cls, value: object) -> object:
        if isinstance(value, bool):
            msg = "db_readiness_timeout_seconds must be a number between 1 and 30 seconds, not a boolean."
            raise ValueError(msg)
        return value

    @field_validator("database_url")
    @classmethod
    def _validate_database_url(cls, value: str) -> str:
        return normalize_asyncpg_database_url(value)

    @field_validator("direct_database_url", mode="before")
    @classmethod
    def _validate_direct_database_url(cls, value: object) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            msg = "direct_database_url must be a string or None."
            raise ValueError(msg)
        if not value.strip():
            return None
        normalized = normalize_asyncpg_database_url(value)
        if is_neon_pooler_url(normalized):
            msg = (
                "DIRECT_DATABASE_URL must point to a direct (unpooled) PostgreSQL endpoint, "
                "not a Neon '-pooler' endpoint."
            )
            raise ValueError(msg)
        return normalized

    @model_validator(mode="after")
    def _validate_direct_matches_primary_database(self) -> Settings:
        if self.environment is Environment.PRODUCTION:
            primary_host = (urllib.parse.urlsplit(self.database_url).hostname or "").lower().rstrip(".")
            if primary_host in _PRODUCTION_FORBIDDEN_LOCAL_DB_HOSTS:
                msg = (
                    "DATABASE_URL must not target a local database host "
                    f"({primary_host!r}) when ENVIRONMENT='production'. "
                    "Configure an explicit production PostgreSQL DATABASE_URL."
                )
                raise ValueError(msg)
            if self.direct_database_url is not None:
                direct_host = (
                    (urllib.parse.urlsplit(self.direct_database_url).hostname or "").lower().rstrip(".")
                )
                if direct_host in _PRODUCTION_FORBIDDEN_LOCAL_DB_HOSTS:
                    msg = (
                        "DIRECT_DATABASE_URL must not target a local database host "
                        f"({direct_host!r}) when ENVIRONMENT='production'."
                    )
                    raise ValueError(msg)
        _ = derive_direct_database_url(self.database_url, self.direct_database_url)
        return self

    # --- Redis ---------------------------------------------------------------
    redis_url: str | None = Field(
        default=None,
        description="Optional Redis URL (not required when caching/Celery are disabled).",
    )

    @field_validator("redis_url", mode="before")
    @classmethod
    def _validate_redis_url(cls, value: object) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            msg = "redis_url must be a string or None."
            raise ValueError(msg)
        cleaned = value.strip()
        return cleaned if cleaned else None

    # --- CORS ------------------------------------------------------------------
    backend_cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:5173"]
    )
    backend_cors_origin_regex: str | None = Field(
        default=None,
        description="Optional regex for allowed CORS origins (e.g. Netlify deploy previews).",
    )

    @field_validator("backend_cors_origin_regex", mode="before")
    @classmethod
    def _validate_cors_origin_regex(cls, value: object) -> str | None:
        if value is None:
            return None
        if not isinstance(value, str):
            msg = "backend_cors_origin_regex must be a string or None."
            raise ValueError(msg)
        cleaned = value.strip()
        return cleaned if cleaned else None

    # --- Planning information provider (Milestone 3) ---------------------------
    # Configures the active real-world planning information provider.
    # Defaults to "openstreetmap" for live product operation.
    # Set to "fixture" for deterministic test and demo catalogs.
    planning_provider: str = Field(
        default="openstreetmap",
        description="Active planning information provider ('openstreetmap' or 'fixture').",
    )
    openstreetmap_timeout_seconds: float = Field(
        default=3.0, description="HTTP timeout for live OSM geocoder queries."
    )
    osm_user_agent: str = Field(
        default="Dayform-CapeTownPlanner/1.0 (+https://dayform-lavo.netlify.app)",
        description="Identifying User-Agent sent to OpenStreetMap / Photon / Overpass providers.",
    )
    nominatim_min_interval_seconds: float = Field(
        default=1.1,
        ge=0.0,
        le=10.0,
        description="Minimum spacing between outbound Nominatim requests per backend process.",
    )

    # M16 live mobility feeds. Maps a mobility provider id (e.g. "myciti") to the
    # URL of a public JSON service-status feed. Empty by default: a provider with
    # no entry here is reported as having no live source at all, which is the
    # truthful state for every current Cape Town transit operator.
    mobility_live_feed_urls: dict[str, str] = Field(
        default_factory=dict,
        description="Provider id -> public JSON live service-status feed URL.",
    )

    # --- Job sources (Milestone 3) --------------------------------------------
    # Optional (default None) so an environment without real Adzuna
    # credentials still starts up normally — the ingestion endpoint returns
    # a clear 503 rather than the app failing at startup. Get free
    # credentials at https://developer.adzuna.com.
    adzuna_app_id: str | None = None
    adzuna_app_key: str | None = None
    adzuna_country: str = "us"

    # --- AI provider (Milestone 5) ----------------------------------------------
    # Optional (default None), same reasoning as Adzuna above — the
    # scoring endpoint returns a clear 503 rather than the app failing to
    # start. Verify the current model identifier against
    # https://docs.anthropic.com/en/docs/about-claude/models before
    # deploying — model strings are versioned and change over time.
    anthropic_api_key: str | None = None
    anthropic_model: str = "claude-sonnet-4-5-20250929"

    # --- Document storage (Milestone 6) -----------------------------------------
    # Local disk directory for generated resume/cover-letter PDFs — an
    # interim adapter ahead of Azure Blob Storage (see
    # `docs/architecture/cloud-architecture.md`). Relative paths are
    # resolved against the process's working directory (the container's
    # `/app` in Docker); mount this as a volume in docker-compose.yml if
    # generated documents need to survive a container restart.
    generated_documents_dir: str = "generated_documents"

    # --- Logging -----------------------------------------------------------
    log_level: str = "INFO"

    @field_validator("log_level")
    @classmethod
    def _validate_log_level(cls, value: str) -> str:
        normalized = value.upper()
        allowed = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
        if normalized not in allowed:
            msg = f"log_level must be one of {sorted(allowed)}, got {value!r}"
            raise ValueError(msg)
        return normalized

    @property
    def migration_database_url(self) -> str:
        """Direct (unpooled) database URL for Alembic DDL migrations."""
        return derive_direct_database_url(self.database_url, self.direct_database_url)

    @property
    def is_production(self) -> bool:
        return self.environment is Environment.PRODUCTION

    @property
    def docs_enabled(self) -> bool:
        """Interactive API docs are enabled everywhere except production.

        Matches the API strategy documented in
        `docs/architecture/api-design.md`: OpenAPI docs are a development
        convenience, not something exposed unauthenticated in production.
        """
        return not self.is_production


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide `Settings` instance.

    Cached so repeated calls (e.g. from many FastAPI `Depends(get_settings)`
    usages) don't re-parse the environment on every request — the
    environment doesn't change during a process's lifetime.
    """
    return Settings()
