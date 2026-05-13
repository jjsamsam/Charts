import type { IndicatorToggle } from '../types/market';
import { theme } from '../styles/theme';

interface IndicatorToggleProps {
  activeIndicators: Set<IndicatorToggle>;
  onToggle: (indicator: IndicatorToggle) => void;
}

const INDICATORS: { key: IndicatorToggle; label: string; colors: string[] }[] = [
  { key: 'ma', label: 'MA', colors: [theme.ma5, theme.ma20, theme.ma60, theme.ma120] },
  { key: 'ichimoku', label: '일목', colors: [theme.ichimokuTenkan, theme.ichimokuKijun, theme.ichimokuSenkouA] },
  { key: 'bb', label: 'BB', colors: [theme.bbUpper, theme.bbMiddle, theme.bbLower] },
];

export default function IndicatorToggleBar({ activeIndicators, onToggle }: IndicatorToggleProps) {
  return (
    <div className="indicator-toggle-bar">
      {INDICATORS.map(({ key, label, colors }) => {
        const isActive = activeIndicators.has(key);
        return (
          <button
            key={key}
            className={`indicator-chip ${isActive ? 'active' : ''}`}
            onClick={() => onToggle(key)}
            style={{
              borderColor: isActive ? colors[0] : theme.border,
              backgroundColor: isActive ? theme.chipActive : theme.chipInactive,
            }}
          >
            <span className="indicator-dots">
              {colors.map((c, i) => (
                <span
                  key={i}
                  className="indicator-dot"
                  style={{ backgroundColor: isActive ? c : theme.textMuted }}
                />
              ))}
            </span>
            <span className="indicator-label">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
