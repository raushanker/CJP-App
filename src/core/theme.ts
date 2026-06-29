import { TextStyle, ViewStyle, useColorScheme } from 'react-native';
import { useThemeStore } from '../store/useThemeStore';

/**
 * CJP App — Design System Tokens
 */

export const darkColors = {
  background: '#0B0B0B',
  surface: '#1A1A1A',
  card: '#161616',
  border: '#2A2A2A',
  primary: '#FF6B2C',
  secondary: '#E8E0D1',
  accent: '#C94F1D',
  text: '#FFFFFF',
  textSecondary: '#AFAFAF',
  error: '#EF4444',
  success: '#22C55E',
  warning: '#F59E0B',
} as const;

export const lightColors = {
  background: '#F9FAFB',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  border: '#E5E7EB',
  primary: '#800000',
  secondary: '#4B5563',
  accent: '#4a0000',
  text: '#111827',
  textSecondary: '#6B7280',
  error: '#EF4444',
  success: '#22C55E',
  warning: '#F59E0B',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const typography: Record<string, Omit<TextStyle, 'color'>> = {
  heading1: {
    fontSize: 32,
    fontWeight: 'bold',
    letterSpacing: -0.5,
  },
  heading2: {
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: -0.3,
  },
  heading3: {
    fontSize: 20,
    fontWeight: '600',
  },
  body: {
    fontSize: 16,
    fontWeight: '400',
    lineHeight: 24,
  },
  bodySmall: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
};

export const shadows: Record<string, ViewStyle> = {
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  cardLarge: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  subtle: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
};

// Note: For backwards compatibility before refactoring is complete, we alias `colors` to `lightColors`
// Once all files are refactored to use `useAppTheme`, this export will be removed.
export const colors = lightColors;

export type AppTheme = {
  isDark: boolean;
  colors: Record<keyof typeof lightColors, string>;
  spacing: typeof spacing;
  borderRadius: typeof borderRadius;
  typography: typeof typography;
  shadows: typeof shadows;
};

export const useAppTheme = (): AppTheme => {
  const colorScheme = useColorScheme();
  const themePref = useThemeStore((s) => s.themePreference);

  const isDark =
    themePref === 'dark' || (themePref === 'system' && colorScheme === 'dark');

  const activeColors = isDark ? darkColors : lightColors;

  return {
    isDark,
    colors: activeColors,
    spacing,
    borderRadius,
    typography,
    shadows,
  };
};

import { StyleSheet } from 'react-native';

export const makeStyles = <T>(
  stylesFactory: (theme: AppTheme) => T
) => {
  return () => {
    const theme = useAppTheme();
    return stylesFactory(theme);
  };
};

export const theme = {
  colors: lightColors,
  spacing,
  borderRadius,
  typography,
  shadows,
} as const;

export default theme;
