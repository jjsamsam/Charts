"""Yahoo Finance data service using yfinance library."""

from __future__ import annotations

import logging
from datetime import datetime
from typing import List, Optional

import numpy as np
import yfinance as yf

from app.models.dto import SeriesPoint

logger = logging.getLogger(__name__)

# Mapping from our range parameter to yfinance period parameter
RANGE_MAP = {
    "1mo": "1mo",
    "3mo": "3mo",
    "6mo": "6mo",
    "1y": "1y",
    "3y": "3y",
    "5y": "5y",
}

# Valid intervals for yfinance
VALID_INTERVALS = {"1d", "1wk", "1mo"}


def _safe_float(val: object) -> Optional[float]:
    """Convert a value to float, returning None for NaN/None."""
    if val is None:
        return None
    try:
        f = float(val)
        if np.isnan(f) or np.isinf(f):
            return None
        return round(f, 4)
    except (TypeError, ValueError):
        return None


async def fetch_yahoo_series(
    symbol: str,
    range_str: str = "6mo",
    interval: str = "1d",
) -> List[SeriesPoint]:
    """Fetch OHLCV time series from Yahoo Finance."""
    period = RANGE_MAP.get(range_str, "6mo")
    if interval not in VALID_INTERVALS:
        interval = "1d"

    logger.info(f"Fetching Yahoo data: {symbol}, period={period}, interval={interval}")

    try:
        ticker = yf.Ticker(symbol)
        df = ticker.history(period=period, interval=interval)

        if df.empty:
            logger.warning(f"No data returned for {symbol}")
            return []

        points: List[SeriesPoint] = []
        for idx, row in df.iterrows():
            if isinstance(idx, datetime):
                time_str = idx.strftime("%Y-%m-%d")
            else:
                time_str = str(idx)[:10]

            o = _safe_float(row.get("Open"))
            h = _safe_float(row.get("High"))
            l = _safe_float(row.get("Low"))
            c = _safe_float(row.get("Close"))
            v = _safe_float(row.get("Volume"))

            # Skip rows where all OHLC are None (corrupt data)
            if all(x is None for x in [o, h, l, c]):
                continue

            points.append(SeriesPoint(
                time=time_str,
                open=o,
                high=h,
                low=l,
                close=c,
                volume=v,
            ))

        logger.info(f"Fetched {len(points)} points for {symbol}")
        return points

    except Exception as e:
        logger.error(f"Yahoo fetch error for {symbol}: {e}")
        raise


def get_asset_name(symbol: str) -> str:
    """Try to get the long name for a symbol from Yahoo."""
    try:
        ticker = yf.Ticker(symbol)
        info = ticker.info
        return info.get("longName") or info.get("shortName") or symbol
    except Exception:
        return symbol
