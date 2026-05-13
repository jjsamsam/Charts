import importlib
import sys
import types
import unittest
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional


BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


def load_indicator_service():
    fake_models = types.ModuleType("app.models")
    fake_dto = types.ModuleType("app.models.dto")

    @dataclass
    class SeriesPoint:
        time: str
        open: Optional[float] = None
        high: Optional[float] = None
        low: Optional[float] = None
        close: Optional[float] = None
        volume: Optional[float] = None

    @dataclass
    class IndicatorPoint:
        time: str
        value: Optional[float] = None

    @dataclass
    class BollingerPoint:
        time: str
        upper: Optional[float] = None
        middle: Optional[float] = None
        lower: Optional[float] = None

    @dataclass
    class IchimokuPoint:
        time: str
        tenkan: Optional[float] = None
        kijun: Optional[float] = None
        senkou_a: Optional[float] = None
        senkou_b: Optional[float] = None
        chikou: Optional[float] = None

    @dataclass
    class IndicatorData:
        ma5: List[IndicatorPoint] = field(default_factory=list)
        ma20: List[IndicatorPoint] = field(default_factory=list)
        ma60: List[IndicatorPoint] = field(default_factory=list)
        ma120: List[IndicatorPoint] = field(default_factory=list)
        ichimoku: List[IchimokuPoint] = field(default_factory=list)
        bollinger: List[BollingerPoint] = field(default_factory=list)

    fake_dto.SeriesPoint = SeriesPoint
    fake_dto.IndicatorPoint = IndicatorPoint
    fake_dto.BollingerPoint = BollingerPoint
    fake_dto.IchimokuPoint = IchimokuPoint
    fake_dto.IndicatorData = IndicatorData
    fake_models.dto = fake_dto

    sys.modules["app.models"] = fake_models
    sys.modules["app.models.dto"] = fake_dto
    sys.modules.pop("app.services.indicator_service", None)

    module = importlib.import_module("app.services.indicator_service")
    return importlib.reload(module), SeriesPoint


indicator_service, SeriesPoint = load_indicator_service()


class IndicatorServiceTest(unittest.TestCase):
    def test_calc_sma_requires_enough_valid_values_in_window(self) -> None:
        result = indicator_service._calc_sma(
            times=["t1", "t2", "t3", "t4", "t5"],
            values=[1.0, None, None, None, 5.0],
            period=5,
        )

        self.assertEqual([point.value for point in result], [None, None, None, None, None])

    def test_calc_sma_averages_available_values_once_threshold_is_met(self) -> None:
        result = indicator_service._calc_sma(
            times=["t1", "t2", "t3", "t4", "t5"],
            values=[1.0, 2.0, None, 4.0, 5.0],
            period=5,
        )

        self.assertEqual(result[-1].value, 3.0)

    def test_calc_bollinger_returns_flat_band_for_flat_prices(self) -> None:
        result = indicator_service._calc_bollinger(
            times=[f"t{i}" for i in range(20)],
            closes=[10.0] * 20,
            period=20,
            num_std=2.0,
        )

        self.assertIsNone(result[18].middle)
        self.assertEqual(result[19].upper, 10.0)
        self.assertEqual(result[19].middle, 10.0)
        self.assertEqual(result[19].lower, 10.0)

    def test_calc_ichimoku_applies_displacement_and_window_rules(self) -> None:
        points = [
            SeriesPoint(
                time=f"2024-01-{index + 1:02d}",
                open=index + 4.0,
                high=index + 10.0,
                low=float(index),
                close=index + 5.0,
                volume=1000.0 + index,
            )
            for index in range(60)
        ]

        result = indicator_service._calc_ichimoku(
            times=[point.time for point in points],
            highs=[point.high for point in points],
            lows=[point.low for point in points],
            closes=[point.close for point in points],
        )

        self.assertEqual(result[0].tenkan, 5.0)
        self.assertEqual(result[0].kijun, 5.0)
        self.assertEqual(result[0].chikou, 31.0)
        self.assertEqual(result[25].senkou_a, None)
        self.assertEqual(result[51].tenkan, 52.0)
        self.assertEqual(result[51].kijun, 43.5)
        self.assertEqual(result[51].senkou_a, 21.75)
        self.assertEqual(result[51].senkou_b, 17.5)

    def test_calculate_indicators_builds_all_indicator_sets(self) -> None:
        points = [
            SeriesPoint(
                time=f"2024-02-{index + 1:02d}",
                open=index + 1.0,
                high=index + 3.0,
                low=index + 0.5,
                close=index + 2.0,
                volume=100.0 + index,
            )
            for index in range(60)
        ]

        indicator_data = indicator_service.calculate_indicators(points)

        self.assertEqual(len(indicator_data.ma5), 60)
        self.assertEqual(len(indicator_data.ma20), 60)
        self.assertEqual(len(indicator_data.ma60), 60)
        self.assertEqual(len(indicator_data.ma120), 60)
        self.assertEqual(len(indicator_data.bollinger), 60)
        self.assertEqual(len(indicator_data.ichimoku), 60)


if __name__ == "__main__":
    unittest.main()
