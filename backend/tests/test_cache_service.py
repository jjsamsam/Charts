import sys
import unittest
from pathlib import Path
from unittest.mock import patch


BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.services.cache_service import CacheService


class CacheServiceTest(unittest.TestCase):
    def setUp(self) -> None:
        self.cache = CacheService()

    def test_set_and_get_returns_cached_value_before_expiry(self) -> None:
        with patch("app.services.cache_service.time.time", return_value=100.0):
            self.cache.set("series:aapl", {"price": 123}, ttl=30)

        with patch("app.services.cache_service.time.time", return_value=120.0):
            self.assertEqual(self.cache.get("series:aapl"), {"price": 123})

    def test_get_returns_none_and_removes_expired_entry(self) -> None:
        with patch("app.services.cache_service.time.time", return_value=100.0):
            self.cache.set("series:aapl", {"price": 123}, ttl=30)

        with patch("app.services.cache_service.time.time", return_value=131.0):
            self.assertIsNone(self.cache.get("series:aapl"))

        self.assertNotIn("series:aapl", self.cache._store)

    def test_evict_expired_only_removes_stale_entries(self) -> None:
        with patch("app.services.cache_service.time.time", return_value=100.0):
            self.cache.set("expired", 1, ttl=10)
            self.cache.set("fresh", 2, ttl=50)

        with patch("app.services.cache_service.time.time", return_value=120.0):
            evicted = self.cache.evict_expired()

        self.assertEqual(evicted, 1)
        self.assertIsNone(self.cache.get("expired"))
        with patch("app.services.cache_service.time.time", return_value=120.0):
            self.assertEqual(self.cache.get("fresh"), 2)

    def test_make_key_uses_all_segments_in_stable_order(self) -> None:
        key = self.cache.make_key("yahoo", "AAPL", "6mo", "1d")
        self.assertEqual(key, "series:yahoo:AAPL:6mo:1d")


if __name__ == "__main__":
    unittest.main()
