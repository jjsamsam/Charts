import type { AssetType } from '../types/market';
import { theme } from '../styles/theme';

interface CategoryTabsProps {
  active: string | null;
  onChange: (category: string | null) => void;
}

const CATEGORIES: { value: AssetType | null; label: string; color: string }[] = [
  { value: null, label: 'All', color: theme.textPrimary },
  { value: 'stock', label: 'Stocks', color: theme.categoryStock },
  { value: 'index', label: 'Indexes', color: theme.categoryIndex },
  { value: 'commodity', label: 'Comm.', color: theme.categoryCommodity },
  { value: 'forex', label: 'Forex', color: theme.categoryForex },
  { value: 'rate', label: 'Rates', color: theme.categoryRate },
];

export default function CategoryTabs({ active, onChange }: CategoryTabsProps) {
  return (
    <div className="category-tabs">
      {CATEGORIES.map((cat) => {
        const isActive = active === cat.value;
        return (
          <button
            key={cat.label}
            className={`category-tab ${isActive ? 'active' : ''}`}
            onClick={() => onChange(cat.value)}
            style={{
              color: isActive ? cat.color : theme.textSecondary,
              borderBottomColor: isActive ? cat.color : 'transparent',
            }}
          >
            {cat.label}
          </button>
        );
      })}
    </div>
  );
}
