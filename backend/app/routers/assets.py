"""Preset assets router."""

from typing import List, Optional

from fastapi import APIRouter

from app.models.dto import AssetInfo

router = APIRouter(prefix="/api/assets", tags=["assets"])

PRESETS: List[AssetInfo] = [
    # Stocks
    AssetInfo(symbol="AAPL", name="Apple", asset_type="stock", source="yahoo"),
    AssetInfo(symbol="MSFT", name="Microsoft", asset_type="stock", source="yahoo"),
    AssetInfo(symbol="NVDA", name="NVIDIA", asset_type="stock", source="yahoo"),
    AssetInfo(symbol="TSLA", name="Tesla", asset_type="stock", source="yahoo"),
    AssetInfo(symbol="GOOGL", name="Alphabet", asset_type="stock", source="yahoo"),
    AssetInfo(symbol="AMZN", name="Amazon", asset_type="stock", source="yahoo"),

    # Indexes
    AssetInfo(symbol="^GSPC", name="S&P 500", asset_type="index", source="yahoo"),
    AssetInfo(symbol="^IXIC", name="NASDAQ", asset_type="index", source="yahoo"),
    AssetInfo(symbol="^DJI", name="Dow Jones", asset_type="index", source="yahoo"),
    AssetInfo(symbol="^FTSE", name="FTSE 100", asset_type="index", source="yahoo"),
    AssetInfo(symbol="^N225", name="Nikkei 225", asset_type="index", source="yahoo"),
    AssetInfo(symbol="^KS11", name="KOSPI", asset_type="index", source="yahoo"),

    # Commodities
    AssetInfo(symbol="GC=F", name="Gold", asset_type="commodity", source="yahoo"),
    AssetInfo(symbol="SI=F", name="Silver", asset_type="commodity", source="yahoo"),
    AssetInfo(symbol="CL=F", name="Crude Oil", asset_type="commodity", source="yahoo"),
    AssetInfo(symbol="NG=F", name="Natural Gas", asset_type="commodity", source="yahoo"),

    # Forex
    AssetInfo(symbol="EURUSD=X", name="EUR/USD", asset_type="forex", source="yahoo"),
    AssetInfo(symbol="USDJPY=X", name="USD/JPY", asset_type="forex", source="yahoo"),
    AssetInfo(symbol="GBPUSD=X", name="GBP/USD", asset_type="forex", source="yahoo"),
    AssetInfo(symbol="USDKRW=X", name="USD/KRW", asset_type="forex", source="yahoo"),

    # Rates / Economic Indicators (FRED)
    AssetInfo(symbol="DGS10", name="US 10Y Treasury", asset_type="rate", source="fred"),
    AssetInfo(symbol="FEDFUNDS", name="Fed Funds Rate", asset_type="rate", source="fred"),
    AssetInfo(symbol="CPIAUCSL", name="CPI (Urban)", asset_type="rate", source="fred"),
    AssetInfo(symbol="UNRATE", name="Unemployment Rate", asset_type="rate", source="fred"),
]


@router.get("/presets")
async def get_presets(category: Optional[str] = None) -> List[AssetInfo]:
    """Return the preset asset list, optionally filtered by category."""
    if category:
        return [a for a in PRESETS if a.asset_type == category]
    return PRESETS
