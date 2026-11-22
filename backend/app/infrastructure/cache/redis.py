"""Redis client management.

Provides a process-wide async Redis client and a FastAPI dependency for
request-scoped access. Redis serves two roles in Dayform (per
`docs/adr/0004-redis-celery.md`): the Celery broker/result backend (wired
up starting Milestone 8) and short-lived caching (used starting Milestone
3+). This module provides the shared client either role builds on.
"""

from __future__ import annotations

from collections.abc import AsyncGenerator
from functools import lru_cache

import redis.asyncio as redis

from app.core.config import get_settings


@lru_cache
def get_redis_pool() -> redis.ConnectionPool | None:
    """Return the process-wide Redis connection pool, or ``None`` if unset.

    Cached so all callers share one pool rather than opening a new
    connection per request.
    """
    settings = get_settings()
    if not settings.redis_url:
        return None
    return redis.ConnectionPool.from_url(settings.redis_url, decode_responses=True)


async def get_redis_client() -> AsyncGenerator[redis.Redis]:
    """FastAPI dependency yielding a Redis client bound to the shared pool."""
    pool = get_redis_pool()
    if pool is None:
        msg = "Redis is not configured (REDIS_URL is unset)."
        raise RuntimeError(msg)
    client = redis.Redis(connection_pool=pool)
    try:
        yield client
    finally:
        await client.aclose()


async def dispose_redis_pool() -> None:
    """Disconnect the shared Redis connection pool if configured.

    Called during application shutdown (see `app.main`'s lifespan handler).
    """
    pool = get_redis_pool()
    if pool is not None:
        await pool.disconnect()
