import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from './store/appStore';
import { getSeries } from './services/api';
import type { SeriesResponse, Asset } from './types/market';
import { theme } from './styles/theme';
import ChartPanel from './components/ChartPanel';
import IndicatorToggleBar from './components/IndicatorToggle';
import IntervalSelector from './components/IntervalSelector';
import RangeSelector from './components/RangeSelector';
import Watchlist from './components/Watchlist';
import AssetSelector from './components/AssetSelector';
import './index.css';

// Default asset if none saved
const DEFAULT_ASSET: Asset = {
  symbol: 'AAPL',
  name: 'Apple',
  asset_type: 'stock',
  source: 'yahoo',
};

export default function App() {
  const {
    selectedAsset,
    setSelectedAsset,
    watchlist,
    addToWatchlist,
    removeFromWatchlist,
    isInWatchlist,
    range,
    interval,
    activeIndicators,
    setRange,
    setInterval: setIntervalOption,
    toggleIndicator,
    isLoading,
    error,
    setLoading,
    setError,
  } = useAppStore();

  const [seriesData, setSeriesData] = useState<SeriesResponse | null>(null);
  const [selectorOpen, setSelectorOpen] = useState(false);

  const currentAsset = selectedAsset || DEFAULT_ASSET;

  // Fetch series data when asset/range/interval changes
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getSeries(
        currentAsset.symbol,
        currentAsset.source,
        range,
        interval,
        true,
      );
      setSeriesData(data);
    } catch (err: any) {
      setError(err.message || '데이터를 불러오는데 실패했습니다.');
      setSeriesData(null);
    } finally {
      setLoading(false);
    }
  }, [currentAsset.symbol, currentAsset.source, range, interval, setLoading, setError]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Set default asset on first load
  useEffect(() => {
    if (!selectedAsset) {
      setSelectedAsset(DEFAULT_ASSET);
    }
  }, [selectedAsset, setSelectedAsset]);

  // Calculate price change
  const lastPoint = seriesData?.points?.[seriesData.points.length - 1];
  const prevPoint = seriesData?.points?.[seriesData.points.length - 2];
  const currentPrice = lastPoint?.close;
  const priceChange = currentPrice && prevPoint?.close
    ? currentPrice - prevPoint.close
    : null;
  const changePercent = priceChange && prevPoint?.close
    ? (priceChange / prevPoint.close) * 100
    : null;

  const handleSelectAsset = (asset: Asset) => {
    setSelectedAsset(asset);
  };

  const handleToggleWatchlist = (asset: Asset) => {
    if (isInWatchlist(asset.symbol)) {
      removeFromWatchlist(asset.symbol);
    } else {
      addToWatchlist(asset);
    }
  };

  return (
    <div className="app" style={{ backgroundColor: theme.bg }}>
      {/* Header */}
      <header className="app-header">
        <div className="header-left">
          <span className="app-title">Market Watch</span>
        </div>
        <button
          className="header-add-btn"
          onClick={() => setSelectorOpen(true)}
          aria-label="Open asset selector"
        >
          ＋
        </button>
      </header>

      {/* Current asset info */}
      <div className="asset-info" onClick={() => setSelectorOpen(true)}>
        <div className="asset-info-top">
          <span className="asset-symbol">{currentAsset.symbol}</span>
          <span className="asset-name">{currentAsset.name}</span>
          <button
            className="asset-star-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleToggleWatchlist(currentAsset);
            }}
            style={{
              color: isInWatchlist(currentAsset.symbol)
                ? theme.accentWarning
                : theme.textMuted,
            }}
          >
            {isInWatchlist(currentAsset.symbol) ? '★' : '☆'}
          </button>
        </div>
        {currentPrice != null && (
          <div className="asset-price-row">
            <span className="asset-price">
              {currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            {changePercent != null && (
              <span
                className="asset-change"
                style={{
                  color: changePercent >= 0 ? theme.accentSuccess : theme.accentDanger,
                }}
              >
                {changePercent >= 0 ? '▲' : '▼'}{' '}
                {Math.abs(changePercent).toFixed(2)}%
              </span>
            )}
          </div>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={fetchData} className="retry-btn">재시도</button>
        </div>
      )}

      {/* Chart */}
      <div className="chart-container">
        <ChartPanel
          data={seriesData}
          activeIndicators={activeIndicators}
          isLoading={isLoading}
        />
      </div>

      {/* Controls */}
      <div className="controls">
        <div className="control-row">
          <RangeSelector value={range} onChange={setRange} />
          <IntervalSelector value={interval} onChange={setIntervalOption} />
        </div>
        <IndicatorToggleBar
          activeIndicators={activeIndicators}
          onToggle={toggleIndicator}
        />
      </div>

      {/* Watchlist */}
      <div className="watchlist-section">
        <div className="section-header">
          <span className="section-title">관심종목</span>
        </div>
        <Watchlist
          items={watchlist}
          selectedSymbol={currentAsset.symbol}
          onSelect={handleSelectAsset}
          onRemove={removeFromWatchlist}
        />
      </div>

      {/* Asset Selector Modal */}
      <AssetSelector
        isOpen={selectorOpen}
        onClose={() => setSelectorOpen(false)}
        onSelect={handleSelectAsset}
        watchlist={watchlist}
        onToggleWatchlist={handleToggleWatchlist}
        isInWatchlist={isInWatchlist}
      />
    </div>
  );
}
