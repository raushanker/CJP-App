import React, {  useCallback } from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, View,
  type StyleProp, type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme, spacing } from '../../core/theme';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  size?: ButtonSize;
  style?: StyleProp<ViewStyle>;
}

const sizeConfig: Record<ButtonSize, { h: number; px: number; fontSize: number; iconSize: number }> = {
  sm: { h: 36, px: spacing.md, fontSize: 13, iconSize: 16 },
  md: { h: 48, px: spacing.xl, fontSize: 15, iconSize: 20 },
  lg: { h: 56, px: spacing.xxl, fontSize: 16, iconSize: 22 },
};

export const Button: React.FC<ButtonProps> = ({
  title, onPress, variant = 'primary', loading = false,
  disabled = false, icon, size = 'md', style,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();

  const cfg = sizeConfig[size];
  const isDisabled = disabled || loading;

  const getContainerStyle = useCallback(
    (pressed: boolean): ViewStyle[] => {
      const base: ViewStyle = {
        height: cfg.h, paddingHorizontal: cfg.px, borderRadius: theme.borderRadius.md,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        opacity: pressed ? 0.75 : isDisabled ? 0.5 : 1,
      };
      switch (variant) {
        case 'primary': return [base, { backgroundColor: theme.colors.primary }];
        case 'secondary': return [base, { borderWidth: 1.5, borderColor: theme.colors.primary }];
        case 'ghost': return [base];
      }
    },
    [variant, cfg, isDisabled],
  );

  const textColor = variant === 'primary' ? '#FFFFFF' : theme.colors.primary;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [getContainerStyle(pressed), style]}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {icon && (
            <View style={styles.iconWrap}>
              <Ionicons name={icon} size={cfg.iconSize} color={textColor} />
            </View>
          )}
          <Text style={[styles.label, { fontSize: cfg.fontSize, color: textColor }]} numberOfLines={1}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  iconWrap: { marginRight: theme.spacing.sm },
  label: { fontWeight: '700', letterSpacing: 0.3 },
}));

export default Button;
