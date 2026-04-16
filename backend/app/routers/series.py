"""Time series data router."""

from __future__ import annotations

import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from app.config import settings
from app.models.dto import SeriesMeta, SeriesResponse
from app.routers.assets import PRESETS
from app.services.cache_service import cache
from app.services.fred_service import fetch_fred_series
from app.services.indicator_service import calculate_indicators
from app.services.yahoo_service import fetch_yahoo_series

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api", tags=["series"])

_PRESET_MAP = {a.symbol: a for a in PRESETS}


@router.get("/series")
async def get_series(
    symbol: str = Query(..., description="Ticker symbol"),
    source: str = Query("yahoo", description="Data source: yahoo or fred"),
    range: str = Query("6mo", description="Period: 1mo, 3mo, 6mo, 1y, 3y, 5y"),
    interval: str = Query("1d", description="Interval: 1d, 1wk, 1mo"),
    indicators: bool = Query(True, description="Include technical indicators"),
) -> SeriesResponse:
    """Fetch time series data with optional technical indicators."""
    valid_ranges = {"1mo", "3mo", "6mo", "1y", "3y", "5y"}
    if range not in valid_ranges:
        raise HTTPException(status_code=400, detail=f"Invalid range. Must be one of: {valid_ranges}")

    valid_intervals = {"1d", "1wk", "1mo"}
    if interval not in valid_intervals:
        raise HTTPException(status_code=400, detail=f"Invalid interval. Must be one of: {valid_intervals}")

    cache_key = cache.make_key(source, symbol, range, interval)
    cached = cache.get(cache_key)
    if cached is not None:
        logger.info(f"Cache hit: {cache_key}")
        return cached

    try:
        if source == "fred":
            points = await fetch_fred_series(symbol, range, interval)
        else:
            points = await fetch_yahoo_series(symbol, range, interval)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Data fetch error: {e}")
        raise HTTPException(
            status_code=502,
            detail="시계열 데이터를 가져오지 못했습니다. 잠시 후 다시 시도하세요.",
        )

    if not points:
        raise HTTPException(status_code=404, detail=f"'{symbol}'에 대한 데이터가 없습니다.")

    preset = _PRESET_MAP.get(symbol)
    meta = SeriesMeta(
        symbol=symbol,
        name=preset.name if preset else symbol,
        asset_type=preset.asset_type if preset else "stock",
        source=source,
        interval_support=["1d", "1wk", "1mo"],
    )

    indicator_data = None
    if indicators and len(points) > 10 and points[0].open is not None:
        try:
            indicator_data = calculate_indicators(points)
        except Exception as e:
            logger.warning(f"Indicator calculation failed: {e}")

    response = SeriesResponse(meta=meta, points=points, indicators=indicator_data)

    asset_type = meta.asset_type
    ttl = settings.get_cache_ttl(asset_type)
    cache.set(cache_key, response, ttl)
    logger.info(f"Cached {cache_key} with TTL={ttl}s")

    return response
