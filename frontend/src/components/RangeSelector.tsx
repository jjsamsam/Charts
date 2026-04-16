import type { RangeOption } from '../types/market';
import { theme } from '../styles/theme';

interface RangeSelectorProps {
  value: RangeOption;
  onChange: (range: RangeOption) => void;
}

const OPTIONS: { value: RangeOption; label: string }[] = [
  { value: '1mo', label: '1M' },
  { value: '3mo', label: '3M' },
  { value: '6mo', label: '6M' },
  { value: '1y', label: '1Y' },
  { value: '3y', label: '3Y' },
  { value: '5y', label: '5Y' },
];

export default function RangeSelector({ value, onChange }: RangeSelectorProps) {
  return (
    <div className="segment-bar">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          className={`segment-btn ${value === opt.value ? 'active' : ''}`}
          onClick={() => onChange(opt.value)}
          style={{
            color: value === opt.value ? theme.textPrimary : theme.textSecondary,
            backgroundColor: value === opt.value ? theme.bgElevated : 'transparent',
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
