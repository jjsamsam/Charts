import type { Asset, SeriesResponse } from '../types/market';

const API_BASE = import.meta.env.VITE_API_BASE || '';

async function fetchJson<T>(url: string): Promise<T> {
  const resp = await fetch(url);
  if (!resp.ok) {
    const body = await resp.json().catch(() => null);
    const message = body?.detail || `HTTP ${resp.status}`;
    throw new Error(message);
  }
  return resp.json();
}

export async function getPresets(category?: string): Promise<Asset[]> {
  const params = category ? `?category=${category}` : '';
  return fetchJson<Asset[]>(`${API_BASE}/api/assets/presets${params}`);
}

export async function searchTickers(query: string, limit: number = 15): Promise<Asset[]> {
  if (!query.trim()) return [];
  const params = new URLSearchParams({ q: query.trim(), limit: String(limit) });
  return fetchJson<Asset[]>(`${API_BASE}/api/search?${params}`);
}

export async function getSeries(
  symbol: string,
  source: string = 'yahoo',
  range: string = '6mo',
  interval: string = '1d',
  indicators: boolean = true,
): Promise<SeriesResponse> {
  const params = new URLSearchParams({
    symbol,
    source,
    range,
    interval,
    indicators: String(indicators),
  });
  return fetchJson<SeriesResponse>(`${API_BASE}/api/series?${params}`);
}
