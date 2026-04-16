"""FRED (Federal Reserve Economic Data) service."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import List

import httpx

from app.config import settings
from app.models.dto import SeriesPoint

logger = logging.getLogger(__name__)

FRED_BASE_URL = "https://api.stlouisfed.org/fred/series/observations"

RANGE_DAYS = {
    "1mo": 30,
    "3mo": 90,
    "6mo": 180,
    "1y": 365,
    "3y": 365 * 3,
    "5y": 365 * 5,
}


async def fetch_fred_series(
    symbol: str,
    range_str: str = "5y",
    interval: str = "1d",
) -> List[SeriesPoint]:
    """Fetch time series from FRED API."""
    api_key = settings.FRED_API_KEY
    if not api_key:
        logger.warning("FRED API key not set.")
        raise ValueError(
            "FRED API 키가 설정되지 않았습니다. "
            ".env 파일에 FRED_API_KEY를 설정해 주세요."
        )

    days = RANGE_DAYS.get(range_str, 365 * 5)
    start_date = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d")
    end_date = datetime.now().strftime("%Y-%m-%d")

    params = {
        "series_id": symbol,
        "api_key": api_key,
        "file_type": "json",
        "observation_start": start_date,
        "observation_end": end_date,
        "sort_order": "asc",
    }

    logger.info(f"Fetching FRED data: {symbol}, start={start_date}")

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.get(FRED_BASE_URL, params=params)
            resp.raise_for_status()
            data = resp.json()

        observations = data.get("observations", [])
        points: List[SeriesPoint] = []

        for obs in observations:
            value_str = obs.get("value", ".")
            if value_str == "." or value_str is None:
                continue

            try:
                close = round(float(value_str), 4)
            except ValueError:
                continue

            points.append(SeriesPoint(
                time=obs["date"],
                close=close,
            ))

        if interval in ("1wk", "1mo") and len(points) > 0:
            points = _resample_points(points, interval)

        logger.info(f"Fetched {len(points)} points from FRED for {symbol}")
        return points

    except httpx.HTTPStatusError as e:
        logger.error(f"FRED HTTP error for {symbol}: {e}")
        raise
    except Exception as e:
        logger.error(f"FRED fetch error for {symbol}: {e}")
        raise


def _resample_points(
    points: List[SeriesPoint], interval: str
) -> List[SeriesPoint]:
    """Resample daily points to weekly or monthly."""
    if not points:
        return points

    from datetime import datetime as dt

    result: List[SeriesPoint] = []
    current_bucket = None
    last_point = None

    for p in points:
        d = dt.strptime(p.time, "%Y-%m-%d")
        if interval == "1wk":
            bucket = d.isocalendar()[:2]
        else:
            bucket = (d.year, d.month)

        if current_bucket is not None and bucket != current_bucket:
            if last_point is not None:
                result.append(last_point)

        current_bucket = bucket
        last_point = p

    if last_point is not None:
        result.append(last_point)

    return result
