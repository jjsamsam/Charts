import { useState, useEffect, useRef, useCallback } from 'react';
import type { Asset } from '../types/market';
import { getPresets, searchTickers } from '../services/api';
import CategoryTabs from './CategoryTabs';
import { theme } from '../styles/theme';

interface AssetSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (asset: Asset) => void;
  watchlist: Asset[];
  onToggleWatchlist: (asset: Asset) => void;
  isInWatchlist: (symbol: string) => boolean;
}

export default function AssetSelector({
  isOpen,
  onClose,
  onSelect,
  watchlist,
  onToggleWatchlist,
  isInWatchlist,
}: AssetSelectorProps) {
  const [presets, setPresets] = useState<Asset[]>([]);
  const [category, setCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Asset[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMode, setSearchMode] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load presets
  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    getPresets()
      .then(setPresets)
      .catch(() => setPresets([]))
      .finally(() => setLoading(false));
  }, [isOpen]);

  // Reset search on close
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setSearchResults([]);
      setSearchMode(false);
    }
  }, [isOpen]);

  // Debounced search
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchMode(false);
      setSearchResults([]);
      return;
    }

    setSearchMode(true);

    // Debounce API call
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const results = await searchTickers(query);
        setSearchResults(results);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 400);
  }, []);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  if (!isOpen) return null;

  // Determine which list to show
  const displayList = searchMode
    ? searchResults
    : category
      ? presets.filter((a) => a.asset_type === category)
      : presets;

  const isListLoading = searchMode ? searching : loading;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>종목 선택</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Search input */}
        <div className="search-bar">
          <div className="search-input-wrapper">
            <span className="search-icon">🔍</span>
            <input
              ref={searchInputRef}
              type="text"
              className="search-input"
              placeholder="종목명 또는 티커 검색 (예: Samsung, TSLA, 005930.KS)"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
            {searchQuery && (
              <button
                className="search-clear"
                onClick={() => {
                  setSearchQuery('');
                  setSearchMode(false);
                  setSearchResults([]);
                  searchInputRef.current?.focus();
                }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Category tabs (hidden during search) */}
        {!searchMode && <CategoryTabs active={category} onChange={setCategory} />}

        {/* Search mode indicator */}
        {searchMode && (
          <div className="search-status">
            {searching ? (
              <span>검색 중...</span>
            ) : searchResults.length > 0 ? (
              <span className="search-count">{searchResults.length}개 결과</span>
            ) : searchQuery.trim() ? (
              <span className="search-empty">검색 결과가 없습니다</span>
            ) : null}
          </div>
        )}

        {/* Asset list */}
        {isListLoading && !searchMode ? (
          <div className="modal-loading">
            <div className="spinner" />
          </div>
        ) : (
          <div className="asset-list">
            {displayList.map((asset) => (
              <div
                key={asset.symbol}
                className="asset-list-item"
                onClick={() => {
                  onSelect(asset);
                  onClose();
                }}
              >
                <div className="asset-list-info">
                  <span className="asset-list-symbol">{asset.symbol}</span>
                  <span className="asset-list-name">{asset.name}</span>
                </div>
                <div className="asset-list-actions">
                  <span className="asset-list-type">{asset.asset_type}</span>
                  <button
                    className="asset-star"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWatchlist(asset);
                    }}
                    style={{
                      color: isInWatchlist(asset.symbol)
                        ? theme.accentWarning
                        : theme.textMuted,
                    }}
                  >
                    {isInWatchlist(asset.symbol) ? '★' : '☆'}
                  </button>
                </div>
              </div>
            ))}

            {/* Direct ticker entry hint */}
            {searchMode && !searching && searchResults.length === 0 && searchQuery.trim() && (
              <div
                className="asset-list-item direct-entry"
                onClick={() => {
                  const directAsset: Asset = {
                    symbol: searchQuery.trim().toUpperCase(),
                    name: searchQuery.trim().toUpperCase(),
                    asset_type: 'stock',
                    source: 'yahoo',
                  };
                  onSelect(directAsset);
                  onClose();
                }}
              >
                <div className="asset-list-info">
                  <span className="asset-list-symbol">{searchQuery.trim().toUpperCase()}</span>
                  <span className="asset-list-name">직접 티커로 검색</span>
                </div>
                <span className="direct-entry-arrow">→</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
