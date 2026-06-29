import React, {  useEffect, useRef } from 'react';
import {
  Animated, StyleSheet, Text, View,
  type StyleProp, type ViewStyle,
} from 'react-native';
import { makeStyles, useAppTheme } from '../../core/theme';

export interface ProgressBarProps {
  progress: number;
  color?: string;
  height?: number;
  showLabel?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  progress,
  color,
  height = 8,
  showLabel = false,
  style,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const barColor = color || theme.colors.primary;

  const animatedWidth = useRef(new Animated.Value(0)).current;
  const clampedProgress = Math.min(1, Math.max(0, progress));

  useEffect(() => {
    Animated.timing(animatedWidth, {
      toValue: clampedProgress,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [clampedProgress, animatedWidth]);

  return (
    <View style={style}>
      {showLabel && (
        <Text style={styles.label}>{Math.round(clampedProgress * 100)}%</Text>
      )}
      <View style={[styles.track, { height, borderRadius: height / 2 }]}>
        <Animated.View
          style={[
            styles.fill,
            {
              height,
              borderRadius: height / 2,
              backgroundColor: barColor,
              width: animatedWidth.interpolate({
                inputRange: [0, 1],
                outputRange: ['0%', '100%'],
              }),
            },
          ]}
        />
      </View>
    </View>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  track: {
    width: '100%',
    backgroundColor: theme.colors.border,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  label: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: theme.spacing.xs,
    textAlign: 'right',
  },
}));

export default ProgressBar;
