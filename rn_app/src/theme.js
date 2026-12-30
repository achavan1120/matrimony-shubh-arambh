import { Platform } from 'react-native';

export const colors = {
  primary: '#6200ee',
  primaryLight: '#f3ebff',
  accent: '#c2185b',
  accentLight: '#fce4ec',
  background: '#f6f7fb',
  surface: '#ffffff',
  surfaceMuted: '#eef0f6',
  border: '#e5e7eb',
  borderStrong: '#d1d5db',
  text: '#111827',
  textSecondary: '#4b5563',
  textMuted: '#9ca3af',
  white: '#ffffff',
  danger: '#dc2626',
  dangerLight: '#fee2e2',
  success: '#16a34a',
  successLight: '#dcfce7',
  info: '#2563eb',
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
};

export const shadow = Platform.select({
  web: {
    boxShadow: '0px 2px 10px rgba(17, 24, 39, 0.06)',
  },
  default: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
});

export const maxContentWidth = Platform.OS === 'web' ? 800 : 680;
