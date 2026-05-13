// ── Theme & color constants ───────────────────────────────────────
// Semi-dark palette optimized for indicator visibility on mobile

export const theme = {
  // Backgrounds
  bg: '#0f1724',
  bgCard: '#162033',
  bgElevated: '#1c2a42',
  bgHover: '#223350',

  // Text
  textPrimary: '#e8edf5',
  textSecondary: '#8893a7',
  textMuted: '#5a6478',

  // Candles
  candleUp: '#00d4aa',
  candleDown: '#ff6b6b',
  candleUpWick: '#00d4aa',
  candleDownWick: '#ff6b6b',

  // Moving Averages
  ma5: '#ffd43b',
  ma20: '#ff922b',
  ma60: '#339af0',
  ma120: '#ff6b6b',

  // Ichimoku
  ichimokuTenkan: '#74c0fc',
  ichimokuKijun: '#f783ac',
  ichimokuSenkouA: '#51cf66',
  ichimokuSenkouB: '#ff8787',
  ichimokuChikou: '#b197fc',
  ichimokuCloudBullish: 'rgba(81, 207, 102, 0.28)',
  ichimokuCloudBearish: 'rgba(255, 135, 135, 0.22)',

  // Bollinger Bands
  bbUpper: '#339af0',
  bbMiddle: '#adb5bd',
  bbLower: '#339af0',
  bbFill: 'rgba(51, 154, 240, 0.08)',

  // Grid & axes
  grid: '#1e2a3a',
  axis: '#2d3b50',
  crosshair: '#4a5568',

  // Accent
  accentPrimary: '#4dabf7',
  accentSuccess: '#00d4aa',
  accentDanger: '#ff6b6b',
  accentWarning: '#ffd43b',

  // UI elements
  border: '#2d3b50',
  chipActive: '#2b4a7a',
  chipInactive: '#1c2a42',

  // Category tab colors
  categoryStock: '#4dabf7',
  categoryIndex: '#cc5de8',
  categoryCommodity: '#ffd43b',
  categoryForex: '#00d4aa',
  categoryRate: '#ff922b',
} as const;

export type Theme = typeof theme;
