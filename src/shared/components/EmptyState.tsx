import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../core/theme';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'document-text-outline', title, subtitle, actionLabel, onAction, style,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        <Ionicons name={icon} size={40} color={theme.colors.textSecondary} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      {actionLabel && onAction && (
        <View style={styles.buttonWrap}>
          <Button title={actionLabel} onPress={onAction} size="sm" />
        </View>
      )}
    </View>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.xxl,
  },
  iconCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: theme.colors.surface, alignItems: 'center', justifyContent: 'center',
    marginBottom: theme.spacing.xl,
  },
  title: {
    color: theme.colors.text, fontSize: 18, fontWeight: '700',
    textAlign: 'center', marginBottom: theme.spacing.sm,
  },
  subtitle: {
    color: theme.colors.textSecondary, fontSize: 14,
    textAlign: 'center', lineHeight: 20,
  },
  buttonWrap: { marginTop: theme.spacing.xxl },
}));

export default EmptyState;
