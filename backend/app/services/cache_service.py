"""In-memory TTL cache to protect external API rate limits."""

from __future__ import annotations

import time
from typing import Any, Dict, Optional


class CacheEntry:
    """A single cached value with expiry."""

    __slots__ = ("value", "expires_at")

    def __init__(self, value: Any, ttl: int) -> None:
        self.value = value
        self.expires_at = time.time() + ttl


class CacheService:
    """Simple thread-safe in-memory cache with TTL eviction."""

    def __init__(self) -> None:
        self._store: Dict[str, CacheEntry] = {}

    def get(self, key: str) -> Optional[Any]:
        entry = self._store.get(key)
        if entry is None:
            return None
        if time.time() > entry.expires_at:
            del self._store[key]
            return None
        return entry.value

    def set(self, key: str, value: Any, ttl: int) -> None:
        self._store[key] = CacheEntry(value, ttl)

    def make_key(
        self,
        source: str,
        symbol: str,
        range_str: str,
        interval: str,
    ) -> str:
        return f"series:{source}:{symbol}:{range_str}:{interval}"

    def clear(self) -> None:
        self._store.clear()

    def evict_expired(self) -> int:
        """Remove all expired entries. Returns count of evicted entries."""
        now = time.time()
        expired = [k for k, v in self._store.items() if now > v.expires_at]
        for k in expired:
            del self._store[k]
        return len(expired)


# Singleton instance
cache = CacheService()
