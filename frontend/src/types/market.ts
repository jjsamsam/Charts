// ── Market data types ──────────────────────────────────────────────

export interface Asset {
  symbol: string;
  name: string;
  asset_type: AssetType;
  source: 'yahoo' | 'fred';
}

export type AssetType = 'stock' | 'index' | 'commodity' | 'forex' | 'rate';

export interface SeriesPoint {
  time: string;
  open?: number | null;
  high?: number | null;
  low?: number | null;
  close?: number | null;
  volume?: number | null;
}

export interface IndicatorPoint {
  time: string;
  value?: number | null;
}

export interface IchimokuPoint {
  time: string;
  tenkan?: number | null;
  kijun?: number | null;
  senkou_a?: number | null;
  senkou_b?: number | null;
  chikou?: number | null;
}

export interface BollingerPoint {
  time: string;
  upper?: number | null;
  middle?: number | null;
  lower?: number | null;
}

export interface IndicatorData {
  ma5: IndicatorPoint[];
  ma20: IndicatorPoint[];
  ma60: IndicatorPoint[];
  ma120: IndicatorPoint[];
  ichimoku: IchimokuPoint[];
  bollinger: BollingerPoint[];
}

export interface SeriesMeta {
  symbol: string;
  name: string;
  asset_type: string;
  source: string;
  interval_support: string[];
}

export interface SeriesResponse {
  meta: SeriesMeta;
  points: SeriesPoint[];
  indicators?: IndicatorData | null;
}

// ── UI state types ────────────────────────────────────────────────

export type RangeOption = '1mo' | '3mo' | '6mo' | '1y' | '3y' | '5y';
export type IntervalOption = '1d' | '1wk' | '1mo';
export type IndicatorToggle = 'ma' | 'ichimoku' | 'bb';

export interface ChartConfig {
  range: RangeOption;
  interval: IntervalOption;
  activeIndicators: Set<IndicatorToggle>;
}
