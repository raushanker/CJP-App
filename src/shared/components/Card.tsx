import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { borderRadius as br, makeStyles, useAppTheme } from '../../core/theme';

export interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, style, onPress }) => {
  const theme = useAppTheme();
  const styles = useStyles();

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          theme.shadows.card,
          pressed && styles.pressed,
          style,
        ]}
        accessibilityRole="button"
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View style={[styles.card, theme.shadows.card, style]}>
      {children}
    </View>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: br.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.85,
  },
}));

export default Card;
