import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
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

function loadStoredValue<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      selectedAsset: loadStoredValue<Asset | null>('market-watch-last-asset', null),
      setSelectedAsset: (asset) => set({ selectedAsset: asset, error: null }),

      watchlist: loadStoredValue<Asset[]>('market-watch-watchlist', []),
      addToWatchlist: (asset) => {
        const current = get().watchlist;
        if (current.some((a) => a.symbol === asset.symbol)) return;
        const updated = [...current, asset];
        set({ watchlist: updated });
      },
      removeFromWatchlist: (symbol) => {
        const updated = get().watchlist.filter((a) => a.symbol !== symbol);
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
    }),
    {
      name: 'market-watch-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        selectedAsset: state.selectedAsset,
        watchlist: state.watchlist,
      }),
    },
  ),
);
