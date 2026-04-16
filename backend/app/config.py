import os
from typing import Dict, List

from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Application settings loaded from environment variables."""

    FRED_API_KEY: str = os.getenv("FRED_API_KEY", "")

    # Cache TTL in seconds
    CACHE_TTL_STOCK: int = 1800       # 30 minutes for stocks/indexes
    CACHE_TTL_COMMODITY: int = 1800   # 30 minutes for commodities
    CACHE_TTL_FOREX: int = 1800       # 30 minutes for forex
    CACHE_TTL_RATE: int = 21600       # 6 hours for rates/economic indicators

    # CORS origins (Tailscale + local dev)
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "*",  # Allow Tailscale IPs
    ]

    def get_cache_ttl(self, asset_type: str) -> int:
        ttl_map: Dict[str, int] = {
            "stock": self.CACHE_TTL_STOCK,
            "index": self.CACHE_TTL_STOCK,
            "commodity": self.CACHE_TTL_COMMODITY,
            "forex": self.CACHE_TTL_FOREX,
            "rate": self.CACHE_TTL_RATE,
        }
        return ttl_map.get(asset_type, self.CACHE_TTL_STOCK)


settings = Settings()
