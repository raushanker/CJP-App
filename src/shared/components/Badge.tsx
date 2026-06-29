import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useAppTheme } from '../../core/theme';

type BadgeVariant = 'primary' | 'secondary' | 'success' | 'warning';

export interface BadgeProps {
  text: string;
  variant?: BadgeVariant;
  style?: StyleProp<ViewStyle>;
}

const getVariantColors = (theme: any): Record<BadgeVariant, { bg: string; text: string }> => ({
  primary: { bg: 'rgba(255, 107, 44, 0.15)', text: theme.colors.primary },
  secondary: { bg: 'rgba(232, 224, 209, 0.12)', text: theme.colors.secondary },
  success: { bg: 'rgba(34, 197, 94, 0.15)', text: theme.colors.success },
  warning: { bg: 'rgba(245, 158, 11, 0.15)', text: theme.colors.warning },
});

export const Badge: React.FC<BadgeProps> = ({ text, variant = 'primary', style }) => {
  const theme = useAppTheme();
  const styles = useStyles();

  const scheme = getVariantColors(theme)[variant];
  return (
    <View style={[styles.badge, { backgroundColor: scheme.bg }, style]}>
      <Text style={[styles.text, { color: scheme.text }]}>{text}</Text>
    </View>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full,
  },
  text: { fontSize: 12, fontWeight: '600', letterSpacing: 0.2 },
}));

export default Badge;
