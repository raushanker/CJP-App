import React from 'react';
import {
  Pressable, StyleSheet, Text, View,
  type StyleProp, type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useAppTheme } from '../../core/theme';

export interface HeaderProps {
  title: string;
  onTitlePress?: () => void;
  titleIcon?: keyof typeof Ionicons.glyphMap;
  showBack?: boolean;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  onBack?: () => void;
  rightAction?: () => void;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  /** Optional badge count shown on rightIcon (e.g. notifications) */
  rightBadge?: number;
  /** Custom right side content (overrides rightIcon) */
  rightContent?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const Header: React.FC<HeaderProps> = ({
  title, onTitlePress, titleIcon, showBack = false, leftIcon, onBack, rightAction, rightIcon, rightBadge, rightContent, style,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 16) }, style]}>
      {/* Left side — back button */}
      <View style={styles.side}>
        {showBack && onBack && (
          <Pressable
            onPress={onBack}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name={leftIcon || 'chevron-back'} size={26} color="#FFFFFF" />
          </Pressable>
        )}
      </View>

      {/* Title */}
      {onTitlePress ? (
        <Pressable onPress={onTitlePress} style={styles.titleContainer}>
          <Text style={styles.titleText} numberOfLines={1}>{title}</Text>
          {titleIcon && <Ionicons name={titleIcon} size={16} color="#FFFFFF" style={styles.titleIcon} />}
        </Pressable>
      ) : (
        <View style={styles.titleContainer}>
          <Text style={styles.titleText} numberOfLines={1}>{title}</Text>
        </View>
      )}

      {/* Right side — 3-dot / action */}
      <View style={[styles.side, styles.rightSide]}>
        {rightContent ? (
          rightContent
        ) : rightIcon && rightAction ? (
          <Pressable
            onPress={rightAction}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={({ pressed }) => [styles.iconBtn, styles.rightBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="More options"
          >
            <Ionicons name={rightIcon} size={24} color="#FFFFFF" />
            {/* Badge (optional) */}
            {!!rightBadge && rightBadge > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {rightBadge > 9 ? '9+' : String(rightBadge)}
                </Text>
              </View>
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.primary + 'CC',
    minHeight: 56,
  },
  side: {
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightSide: {
    alignItems: 'flex-end',
  },
  titleContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  titleIcon: {
    marginLeft: 4,
    marginTop: 2,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 40,
    minHeight: 40,
  },
  rightBtn: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  pressed: {
    opacity: 0.6,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: '#EF4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '800',
  },
}));

export default Header;
