import type { IntervalOption } from '../types/market';
import { theme } from '../styles/theme';

interface IntervalSelectorProps {
  value: IntervalOption;
  onChange: (interval: IntervalOption) => void;
}

const OPTIONS: { value: IntervalOption; label: string }[] = [
  { value: '1d', label: '일봉' },
  { value: '1wk', label: '주봉' },
  { value: '1mo', label: '월봉' },
];

export default function IntervalSelector({ value, onChange }: IntervalSelectorProps) {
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
