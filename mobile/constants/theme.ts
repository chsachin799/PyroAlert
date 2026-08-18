// PyroAlert Design System — Dark Navy + Fire-Orange Palette

export const Colors = {
  // Background layers
  background: '#080C18',
  surface: '#0D1220',
  surfaceElevated: '#111827',
  card: '#141C2E',
  cardBorder: '#1E2A40',

  // Fire accent palette
  fireOrange: '#FF4500',
  fireRed: '#E8291A',
  fireAmber: '#FF8C00',
  fireYellow: '#FFD700',

  // Risk level colors
  safe: '#22C55E',
  moderate: '#F59E0B',
  high: '#F97316',
  critical: '#EF4444',

  // Sensor card accents
  tempColor: '#FF6B35',
  humidityColor: '#38BDF8',
  smokeColor: '#A78BFA',
  airQualityColor: '#34D399',
  flameColor: '#FF4500',

  // Text
  textPrimary: '#F1F5F9',
  textSecondary: '#94A3B8',
  textMuted: '#475569',
  textAccent: '#FF4500',

  // UI Elements
  divider: '#1E2A40',
  inputBg: '#111827',
  success: '#22C55E',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#38BDF8',

  // Gradient stops (fire)
  gradientFire: ['#FF4500', '#E8291A'] as const,
  gradientSafe: ['#22C55E', '#16A34A'] as const,
  gradientDark: ['#080C18', '#0D1220'] as const,
  gradientCard: ['#141C2E', '#0D1220'] as const,

  // Gauge arc colors
  gaugeGreen: '#22C55E',
  gaugeYellow: '#F59E0B',
  gaugeOrange: '#F97316',
  gaugeRed: '#EF4444',
};

export const Fonts = {
  regular: 'System',
  medium: 'System',
  bold: 'System',
  mono: 'SpaceMono',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const Shadow = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 12,
  }),
};

export const getRiskColor = (level: string): string => {
  switch (level?.toUpperCase()) {
    case 'SAFE': return Colors.safe;
    case 'MODERATE': return Colors.moderate;
    case 'HIGH': return Colors.high;
    case 'CRITICAL': return Colors.critical;
    default: return Colors.textMuted;
  }
};

export const getRiskGradient = (level: string): readonly [string, string] => {
  switch (level?.toUpperCase()) {
    case 'SAFE': return ['#22C55E', '#16A34A'];
    case 'MODERATE': return ['#F59E0B', '#D97706'];
    case 'HIGH': return ['#F97316', '#EA580C'];
    case 'CRITICAL': return ['#EF4444', '#DC2626'];
    default: return ['#475569', '#334155'];
  }
};
