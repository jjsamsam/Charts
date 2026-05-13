import { useEffect, useRef, useCallback } from 'react';
import {
  createChart,
  CandlestickSeries,
  LineSeries,
  AreaSeries,
  type IChartApi,
  type ISeriesApi,
  type CandlestickData,
  type LineData,
  type AreaData,
  type Time,
  type LineWidth,
  type SeriesType,
  ColorType,
  LineStyle,
  CrosshairMode,
} from 'lightweight-charts';
import { theme } from '../styles/theme';
import type { SeriesResponse, IndicatorToggle } from '../types/market';

interface ChartPanelProps {
  data: SeriesResponse | null;
  activeIndicators: Set<IndicatorToggle>;
  isLoading: boolean;
}

export default function ChartPanel({ data, activeIndicators, isLoading }: ChartPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRefs = useRef<Map<string, ISeriesApi<SeriesType>>>(new Map());

  const clearSeries = useCallback(() => {
    if (!chartRef.current) return;
    seriesRefs.current.forEach((series) => {
      try {
        chartRef.current?.removeSeries(series);
      } catch { /* ignore */ }
    });
    seriesRefs.current.clear();
  }, []);

  // Initialize chart
  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: theme.bg },
        textColor: theme.textSecondary,
        fontFamily: "'Inter', -apple-system, sans-serif",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: theme.grid, style: LineStyle.Dotted },
        horzLines: { color: theme.grid, style: LineStyle.Dotted },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: theme.crosshair, width: 1, style: LineStyle.Dashed, labelBackgroundColor: theme.bgElevated },
        horzLine: { color: theme.crosshair, width: 1, style: LineStyle.Dashed, labelBackgroundColor: theme.bgElevated },
      },
      rightPriceScale: {
        borderColor: theme.axis,
        scaleMargins: { top: 0.1, bottom: 0.1 },
      },
      timeScale: {
        borderColor: theme.axis,
        timeVisible: false,
        rightOffset: 5,
        barSpacing: 6,
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      handleScroll: { vertTouchDrag: false },
      handleScale: { axisPressedMouseMove: { time: true, price: false } },
    });

    chartRef.current = chart;
    const currentSeriesRefs = seriesRefs.current;

    const handleResize = () => {
      if (containerRef.current) {
        chart.applyOptions({ width: containerRef.current.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      chartRef.current = null;
      currentSeriesRefs.clear();
    };
  }, []);

  /**
   * Render Ichimoku Cloud (구름대) using AreaSeries masking technique.
   *
   * Strategy:
   * 1. Cloud top area: AreaSeries at max(senkouA, senkouB) with semi-transparent fill
   *    - Green tint when A >= B (bullish), Red tint when B > A (bearish)
   * 2. Cloud bottom mask: AreaSeries at min(senkouA, senkouB) with background color
   *    - This masks the area below the cloud, leaving only the band between the two spans colored
   */
  function renderIchimokuCloud(
    chart: IChartApi,
    ichimoku: { time: string; senkou_a?: number | null; senkou_b?: number | null }[],
  ) {
    // Prepare cloud data points
    const cloudTopData: AreaData<Time>[] = [];
    const cloudBottomData: AreaData<Time>[] = [];

    for (const p of ichimoku) {
      const a = p.senkou_a;
      const b = p.senkou_b;
      if (a == null || b == null) continue;

      const time = p.time as Time;
      cloudTopData.push({ time, value: Math.max(a, b) });
      cloudBottomData.push({ time, value: Math.min(a, b) });
    }

    if (cloudTopData.length === 0) return;

    // Determine dominant cloud color (use the last few points)
    // For a more accurate rendering, we create two separate cloud fills:
    // one for bullish segments and one for bearish segments

    // Bullish cloud area (where A >= B)
    const bullishData: AreaData<Time>[] = [];
    const bearishData: AreaData<Time>[] = [];

    for (const p of ichimoku) {
      const a = p.senkou_a;
      const b = p.senkou_b;
      if (a == null || b == null) continue;
      const time = p.time as Time;
      if (a >= b) {
        bullishData.push({ time, value: a });
        bearishData.push({ time, value: b }); // placeholder at same level for continuity
      } else {
        bearishData.push({ time, value: b });
        bullishData.push({ time, value: a }); // placeholder
      }
    }

    // Cloud top fill (colored area going down)
    const cloudTopSeries = chart.addSeries(AreaSeries, {
      topColor: theme.ichimokuCloudBullish,
      bottomColor: theme.ichimokuCloudBearish,
      lineColor: 'transparent',
      lineWidth: 1,
      crosshairMarkerVisible: false,
      lastValueVisible: false,
      priceLineVisible: false,
    });
    cloudTopSeries.setData(cloudTopData);
    seriesRefs.current.set('ichCloudTop', cloudTopSeries);

    // Cloud bottom mask (background color fill to "erase" area below the cloud)
    const cloudBottomSeries = chart.addSeries(AreaSeries, {
      topColor: theme.bg,        // opaque background at the top edge
      bottomColor: theme.bg,     // opaque background all the way down
      lineColor: 'transparent',
      lineWidth: 1,
      crosshairMarkerVisible: false,
      lastValueVisible: false,
      priceLineVisible: false,
    });
    cloudBottomSeries.setData(cloudBottomData);
    seriesRefs.current.set('ichCloudBottom', cloudBottomSeries);

    // Add thin Senkou span lines on the cloud edges
    addLineSeries(
      chart, 'ichSenkouA',
      ichimoku.map((p) => ({ time: p.time, value: p.senkou_a })),
      theme.ichimokuSenkouA, 2,
    );
    addLineSeries(
      chart, 'ichSenkouB',
      ichimoku.map((p) => ({ time: p.time, value: p.senkou_b })),
      theme.ichimokuSenkouB, 2,
    );
  }

  /**
   * Render Bollinger Bands fill between upper and lower bands.
   * Same masking technique as Ichimoku cloud.
   */
  function renderBollingerFill(
    chart: IChartApi,
    bollinger: { time: string; upper?: number | null; lower?: number | null }[],
  ) {
    const upperData: AreaData<Time>[] = [];
    const lowerData: AreaData<Time>[] = [];

    for (const p of bollinger) {
      if (p.upper == null || p.lower == null) continue;
      const time = p.time as Time;
      upperData.push({ time, value: p.upper });
      lowerData.push({ time, value: p.lower });
    }

    if (upperData.length === 0) return;

    // Upper band fill
    const bbTopSeries = chart.addSeries(AreaSeries, {
      topColor: 'rgba(51, 154, 240, 0.12)',
      bottomColor: 'rgba(51, 154, 240, 0.03)',
      lineColor: 'transparent',
      lineWidth: 1,
      crosshairMarkerVisible: false,
      lastValueVisible: false,
      priceLineVisible: false,
    });
    bbTopSeries.setData(upperData);
    seriesRefs.current.set('bbFillTop', bbTopSeries);

    // Lower band mask
    const bbBottomSeries = chart.addSeries(AreaSeries, {
      topColor: theme.bg,
      bottomColor: theme.bg,
      lineColor: 'transparent',
      lineWidth: 1,
      crosshairMarkerVisible: false,
      lastValueVisible: false,
      priceLineVisible: false,
    });
    bbBottomSeries.setData(lowerData);
    seriesRefs.current.set('bbFillBottom', bbBottomSeries);
  }

  function addLineSeries(
    chart: IChartApi,
    key: string,
    points: { time: string; value?: number | null }[],
    color: string,
    lineWidth: LineWidth = 1,
    lineStyle: LineStyle = LineStyle.Solid,
  ) {
    const series = chart.addSeries(LineSeries, {
      color,
      lineWidth,
      lineStyle,
      crosshairMarkerVisible: false,
      lastValueVisible: false,
      priceLineVisible: false,
    });

    const lineData: LineData<Time>[] = points
      .filter((p) => p.value != null)
      .map((p) => ({
        time: p.time as Time,
        value: p.value!,
      }));

    if (lineData.length > 0) {
      series.setData(lineData);
      seriesRefs.current.set(key, series);
    }
  }

  // Update data and indicators
  useEffect(() => {
    if (!chartRef.current || !data || !data.points.length) return;

    clearSeries();
    const chart = chartRef.current;

    const isOHLC = data.points[0].open != null;

    if (isOHLC) {
      const indicators = data.indicators;

      // ── Ichimoku Cloud (구름대) — rendered FIRST so it appears behind candles ──
      if (activeIndicators.has('ichimoku') && indicators && indicators.ichimoku.length > 0) {
        renderIchimokuCloud(chart, indicators.ichimoku);
      }

      // ── Bollinger Bands fill — rendered before candles ──
      if (activeIndicators.has('bb') && indicators && indicators.bollinger.length > 0) {
        renderBollingerFill(chart, indicators.bollinger);
      }

      // ── Candlestick series ──
      const candleSeries = chart.addSeries(CandlestickSeries, {
        upColor: theme.candleUp,
        downColor: theme.candleDown,
        wickUpColor: theme.candleUpWick,
        wickDownColor: theme.candleDownWick,
        borderVisible: false,
      });

      const candleData: CandlestickData<Time>[] = data.points
        .filter((p) => p.open != null && p.close != null)
        .map((p) => ({
          time: p.time as Time,
          open: p.open!,
          high: p.high!,
          low: p.low!,
          close: p.close!,
        }));

      candleSeries.setData(candleData);
      seriesRefs.current.set('candle', candleSeries);

      // ── Indicators (lines on top of candles) ──
      if (indicators) {
        // Moving Averages
        if (activeIndicators.has('ma')) {
          addLineSeries(chart, 'ma5', indicators.ma5, theme.ma5, 2);
          addLineSeries(chart, 'ma20', indicators.ma20, theme.ma20, 2);
          addLineSeries(chart, 'ma60', indicators.ma60, theme.ma60, 2);
          addLineSeries(chart, 'ma120', indicators.ma120 ?? [], theme.ma120, 2);
        }

        // Ichimoku lines (on top of cloud)
        if (activeIndicators.has('ichimoku') && indicators.ichimoku.length > 0) {
          addLineSeries(
            chart, 'ichTenkan',
            indicators.ichimoku.map((p) => ({ time: p.time, value: p.tenkan })),
            theme.ichimokuTenkan, 2,
          );
          addLineSeries(
            chart, 'ichKijun',
            indicators.ichimoku.map((p) => ({ time: p.time, value: p.kijun })),
            theme.ichimokuKijun, 2,
          );
          addLineSeries(
            chart, 'ichChikou',
            indicators.ichimoku.map((p) => ({ time: p.time, value: p.chikou })),
            theme.ichimokuChikou, 1, LineStyle.Dotted,
          );
        }

        // Bollinger Bands lines (on top of fill)
        if (activeIndicators.has('bb') && indicators.bollinger.length > 0) {
          addLineSeries(
            chart, 'bbUpper',
            indicators.bollinger.map((p) => ({ time: p.time, value: p.upper })),
            theme.bbUpper, 1, LineStyle.Dashed,
          );
          addLineSeries(
            chart, 'bbMiddle',
            indicators.bollinger.map((p) => ({ time: p.time, value: p.middle })),
            theme.bbMiddle, 1,
          );
          addLineSeries(
            chart, 'bbLower',
            indicators.bollinger.map((p) => ({ time: p.time, value: p.lower })),
            theme.bbLower, 1, LineStyle.Dashed,
          );
        }
      }
    } else {
      // ── Line chart (for FRED rates) ──
      const lineSeries = chart.addSeries(LineSeries, {
        color: theme.accentPrimary,
        lineWidth: 2,
        crosshairMarkerRadius: 4,
        crosshairMarkerBackgroundColor: theme.accentPrimary,
      });

      const lineData: LineData<Time>[] = data.points
        .filter((p) => p.close != null)
        .map((p) => ({
          time: p.time as Time,
          value: p.close!,
        }));

      lineSeries.setData(lineData);
      seriesRefs.current.set('line', lineSeries);
    }

    chart.timeScale().fitContent();
  }, [data, activeIndicators, clearSeries]);

  return (
    <div className="chart-panel" style={{ position: 'relative' }}>
      {activeIndicators.has('ma') && (
        <div className="chart-legend" aria-label="Moving average legend">
          <span className="legend-item">
            <span className="legend-line" style={{ backgroundColor: theme.ma5 }} />
            MA 5
          </span>
          <span className="legend-item">
            <span className="legend-line" style={{ backgroundColor: theme.ma20 }} />
            MA 20
          </span>
          <span className="legend-item">
            <span className="legend-line" style={{ backgroundColor: theme.ma60 }} />
            MA 60
          </span>
          <span className="legend-item">
            <span className="legend-line" style={{ backgroundColor: theme.ma120 }} />
            MA 120
          </span>
        </div>
      )}
      {isLoading && (
        <div className="chart-loading">
          <div className="spinner" />
        </div>
      )}
      <div
        ref={containerRef}
        style={{
          width: '100%',
          height: '100%',
          minHeight: '300px',
        }}
      />
    </div>
  );
}
