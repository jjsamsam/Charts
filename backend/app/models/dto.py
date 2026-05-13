from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel


class AssetInfo(BaseModel):
    """A single asset in the preset list."""
    symbol: str
    name: str
    asset_type: str   # stock, index, commodity, forex, rate
    source: str       # yahoo, fred

    class Config:
        populate_by_name = True


class SeriesPoint(BaseModel):
    """One OHLCV datapoint."""
    time: str
    open: Optional[float] = None
    high: Optional[float] = None
    low: Optional[float] = None
    close: Optional[float] = None
    volume: Optional[float] = None


class IndicatorPoint(BaseModel):
    """A single point for a line-type indicator."""
    time: str
    value: Optional[float] = None


class IchimokuPoint(BaseModel):
    """One point of Ichimoku Cloud data."""
    time: str
    tenkan: Optional[float] = None
    kijun: Optional[float] = None
    senkou_a: Optional[float] = None
    senkou_b: Optional[float] = None
    chikou: Optional[float] = None


class BollingerPoint(BaseModel):
    """One point of Bollinger Band data."""
    time: str
    upper: Optional[float] = None
    middle: Optional[float] = None
    lower: Optional[float] = None


class IndicatorData(BaseModel):
    """All indicator data for a symbol."""
    ma5: List[IndicatorPoint] = []
    ma20: List[IndicatorPoint] = []
    ma60: List[IndicatorPoint] = []
    ma120: List[IndicatorPoint] = []
    ichimoku: List[IchimokuPoint] = []
    bollinger: List[BollingerPoint] = []


class SeriesMeta(BaseModel):
    """Metadata for a series response."""
    symbol: str
    name: str
    asset_type: str
    source: str
    interval_support: List[str] = ["1d", "1wk", "1mo"]


class SeriesResponse(BaseModel):
    """Complete series response including OHLCV and indicators."""
    meta: SeriesMeta
    points: List[SeriesPoint]
    indicators: Optional[IndicatorData] = None


class ErrorResponse(BaseModel):
    """Standard error response."""
    code: str
    message: str
