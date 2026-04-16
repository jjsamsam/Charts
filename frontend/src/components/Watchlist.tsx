import type { Asset } from '../types/market';
import { theme } from '../styles/theme';

interface WatchlistProps {
  items: Asset[];
  selectedSymbol: string | null;
  onSelect: (asset: Asset) => void;
  onRemove: (symbol: string) => void;
}

export default function Watchlist({ items, selectedSymbol, onSelect, onRemove }: WatchlistProps) {
  if (items.length === 0) {
    return (
      <div className="watchlist-empty">
        <span style={{ color: theme.textMuted }}>
          ★ 아이콘을 눌러 관심종목을 추가하세요
        </span>
      </div>
    );
  }

  return (
    <div className="watchlist">
      {items.map((asset) => (
        <div
          key={asset.symbol}
          className={`watchlist-item ${selectedSymbol === asset.symbol ? 'selected' : ''}`}
          onClick={() => onSelect(asset)}
        >
          <div className="watchlist-item-info">
            <span className="watchlist-symbol">{asset.symbol}</span>
            <span className="watchlist-name">{asset.name}</span>
          </div>
          <button
            className="watchlist-remove"
            onClick={(e) => {
              e.stopPropagation();
              onRemove(asset.symbol);
            }}
            aria-label={`Remove ${asset.symbol}`}
          >
            ★
          </button>
        </div>
      ))}
    </div>
  );
}
