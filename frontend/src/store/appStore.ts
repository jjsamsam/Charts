import { create } from 'zustand';
import type { Asset, RangeOption, IntervalOption, IndicatorToggle } from '../types/market';

interface AppState {
  // Currently selected asset
  selectedAsset: Asset | null;
  setSelectedAsset: (asset: Asset) => void;

  // Watchlist
  watchlist: Asset[];
  addToWatchlist: (asset: Asset) => void;
  removeFromWatchlist: (symbol: string) => void;
  isInWatchlist: (symbol: string) => boolean;

  // Chart config
  range: RangeOption;
  interval: IntervalOption;
  activeIndicators: Set<IndicatorToggle>;
  setRange: (range: RangeOption) => void;
  setInterval: (interval: IntervalOption) => void;
  toggleIndicator: (indicator: IndicatorToggle) => void;

  // Category filter
  activeCategory: string | null;
  setActiveCategory: (category: string | null) => void;

  // Loading / error
  isLoading: boolean;
  error: string | null;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

// Load watchlist from localStorage
function loadWatchlist(): Asset[] {
  try {
    const saved = localStorage.getItem('market-watch-watchlist');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function saveWatchlist(watchlist: Asset[]) {
  localStorage.setItem('market-watch-watchlist', JSON.stringify(watchlist));
}

// Load last selected asset
function loadLastAsset(): Asset | null {
  try {
    const saved = localStorage.getItem('market-watch-last-asset');
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function saveLastAsset(asset: Asset) {
  localStorage.setItem('market-watch-last-asset', JSON.stringify(asset));
}

export const useAppStore = create<AppState>((set, get) => ({
  selectedAsset: loadLastAsset(),
  setSelectedAsset: (asset) => {
    saveLastAsset(asset);
    set({ selectedAsset: asset, error: null });
  },

  watchlist: loadWatchlist(),
  addToWatchlist: (asset) => {
    const current = get().watchlist;
    if (current.some((a) => a.symbol === asset.symbol)) return;
    const updated = [...current, asset];
    saveWatchlist(updated);
    set({ watchlist: updated });
  },
  removeFromWatchlist: (symbol) => {
    const updated = get().watchlist.filter((a) => a.symbol !== symbol);
    saveWatchlist(updated);
    set({ watchlist: updated });
  },
  isInWatchlist: (symbol) => get().watchlist.some((a) => a.symbol === symbol),

  range: '6mo',
  interval: '1d',
  activeIndicators: new Set<IndicatorToggle>(['ma']),
  setRange: (range) => set({ range }),
  setInterval: (interval) => set({ interval }),
  toggleIndicator: (indicator) => {
    const current = get().activeIndicators;
    const next = new Set(current);
    if (next.has(indicator)) {
      next.delete(indicator);
    } else {
      next.add(indicator);
    }
    set({ activeIndicators: next });
  },

  activeCategory: null,
  setActiveCategory: (category) => set({ activeCategory: category }),

  isLoading: false,
  error: null,
  setLoading: (loading) => set({ isLoading: loading }),
  setError: (error) => set({ error }),
}));
