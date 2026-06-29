import React, {  useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { borderRadius as br, makeStyles, useAppTheme } from '../../core/theme';

export interface SkeletonLoaderProps {
  width: number | string;
  height: number | string;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  width,
  height,
  borderRadius = br.sm,
  style,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();

  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width as number,
          height: height as number,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  skeleton: {
    backgroundColor: theme.colors.border,
  },
}));

export default SkeletonLoader;
