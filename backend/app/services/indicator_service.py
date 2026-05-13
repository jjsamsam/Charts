"""Technical indicator calculation service."""

from __future__ import annotations

import math
from typing import List, Optional, Sequence

from app.models.dto import (
    BollingerPoint,
    IchimokuPoint,
    IndicatorData,
    IndicatorPoint,
    SeriesPoint,
)


def calculate_indicators(points: List[SeriesPoint]) -> IndicatorData:
    """Calculate all technical indicators for the given series points."""
    closes = [p.close for p in points]
    highs = [p.high for p in points]
    lows = [p.low for p in points]
    times = [p.time for p in points]

    return IndicatorData(
        ma5=_calc_sma(times, closes, 5),
        ma20=_calc_sma(times, closes, 20),
        ma60=_calc_sma(times, closes, 60),
        ma120=_calc_sma(times, closes, 120),
        bollinger=_calc_bollinger(times, closes, 20, 2.0),
        ichimoku=_calc_ichimoku(times, highs, lows, closes),
    )


def _calc_sma(
    times: List[str],
    values: List[Optional[float]],
    period: int,
) -> List[IndicatorPoint]:
    """Calculate Simple Moving Average."""
    result: List[IndicatorPoint] = []
    n = len(values)

    for i in range(n):
        if i < period - 1:
            result.append(IndicatorPoint(time=times[i], value=None))
            continue

        window = values[i - period + 1 : i + 1]
        valid = [v for v in window if v is not None]
        if len(valid) < period * 0.7:
            result.append(IndicatorPoint(time=times[i], value=None))
        else:
            avg = sum(valid) / len(valid)
            result.append(IndicatorPoint(time=times[i], value=round(avg, 4)))

    return result


def _calc_bollinger(
    times: List[str],
    closes: List[Optional[float]],
    period: int = 20,
    num_std: float = 2.0,
) -> List[BollingerPoint]:
    """Calculate Bollinger Bands (SMA ± n*σ)."""
    result: List[BollingerPoint] = []
    n = len(closes)

    for i in range(n):
        if i < period - 1:
            result.append(BollingerPoint(time=times[i]))
            continue

        window = closes[i - period + 1 : i + 1]
        valid = [v for v in window if v is not None]

        if len(valid) < period * 0.7:
            result.append(BollingerPoint(time=times[i]))
            continue

        mean = sum(valid) / len(valid)
        variance = sum((v - mean) ** 2 for v in valid) / len(valid)
        std = math.sqrt(variance)

        result.append(BollingerPoint(
            time=times[i],
            upper=round(mean + num_std * std, 4),
            middle=round(mean, 4),
            lower=round(mean - num_std * std, 4),
        ))

    return result


def _highest(values: Sequence[Optional[float]], start: int, length: int) -> Optional[float]:
    """Get highest value in a window."""
    end = start + 1
    begin = max(0, end - length)
    window = [v for v in values[begin:end] if v is not None]
    return max(window) if window else None


def _lowest(values: Sequence[Optional[float]], start: int, length: int) -> Optional[float]:
    """Get lowest value in a window."""
    end = start + 1
    begin = max(0, end - length)
    window = [v for v in values[begin:end] if v is not None]
    return min(window) if window else None


def _calc_ichimoku(
    times: List[str],
    highs: List[Optional[float]],
    lows: List[Optional[float]],
    closes: List[Optional[float]],
    tenkan_period: int = 9,
    kijun_period: int = 26,
    senkou_b_period: int = 52,
    displacement: int = 26,
) -> List[IchimokuPoint]:
    """Calculate Ichimoku Cloud (일목균형표)."""
    n = len(times)

    tenkan_values: List[Optional[float]] = []
    kijun_values: List[Optional[float]] = []

    for i in range(n):
        h9 = _highest(highs, i, tenkan_period)
        l9 = _lowest(lows, i, tenkan_period)
        if h9 is not None and l9 is not None:
            tenkan_values.append(round((h9 + l9) / 2, 4))
        else:
            tenkan_values.append(None)

        h26 = _highest(highs, i, kijun_period)
        l26 = _lowest(lows, i, kijun_period)
        if h26 is not None and l26 is not None:
            kijun_values.append(round((h26 + l26) / 2, 4))
        else:
            kijun_values.append(None)

    senkou_a_values: List[Optional[float]] = [None] * n
    senkou_b_values: List[Optional[float]] = [None] * n

    for i in range(n):
        src = i - displacement
        if src >= 0:
            t = tenkan_values[src]
            k = kijun_values[src]
            if t is not None and k is not None:
                senkou_a_values[i] = round((t + k) / 2, 4)

            h52 = _highest(highs, src, senkou_b_period)
            l52 = _lowest(lows, src, senkou_b_period)
            if h52 is not None and l52 is not None:
                senkou_b_values[i] = round((h52 + l52) / 2, 4)

    chikou_values: List[Optional[float]] = [None] * n
    for i in range(n):
        future = i + displacement
        if future < n and closes[future] is not None:
            chikou_values[i] = closes[future]

    result: List[IchimokuPoint] = []
    for i in range(n):
        result.append(IchimokuPoint(
            time=times[i],
            tenkan=tenkan_values[i],
            kijun=kijun_values[i],
            senkou_a=senkou_a_values[i],
            senkou_b=senkou_b_values[i],
            chikou=chikou_values[i],
        ))

    return result
