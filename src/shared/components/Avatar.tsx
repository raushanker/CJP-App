import React, { useEffect, useState } from 'react';
import { Image, ImageStyle, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useAppTheme } from '../../core/theme';
import { getOptimizedCloudinaryUrl } from '../../core/imageOptimizer';
import { useUserCacheStore } from '../../store/useUserCacheStore';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  uri?: string | null;
  userId?: string;
  size?: AvatarSize;
  fallback?: string;
  style?: StyleProp<ViewStyle>;
}

const sizeMap: Record<AvatarSize, number> = { sm: 32, md: 48, lg: 80, xl: 120 };
const fontSizeMap: Record<AvatarSize, number> = { sm: 12, md: 16, lg: 28, xl: 40 };

export const Avatar: React.FC<AvatarProps> = ({
  uri, userId, size = 'md', fallback = '?', style,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();

  const cachedUser = useUserCacheStore(state => userId ? state.users[userId] : undefined);
  const fetchUser = useUserCacheStore(state => state.fetchUser);

  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [uri, cachedUser?.profilePhoto]);

  useEffect(() => {
    if (userId && !cachedUser) {
      fetchUser(userId);
    }
  }, [userId, cachedUser, fetchUser]);

  const dimension = sizeMap[size];
  const fontSize = fontSizeMap[size];

  const containerStyle: ViewStyle = {
    width: dimension, height: dimension, borderRadius: dimension / 2,
  };

  const imageStyle: ImageStyle = {
    width: dimension, height: dimension, borderRadius: dimension / 2,
    backgroundColor: theme.colors.border,
  };

  const actualUri = cachedUser?.profilePhoto || uri;

  // Only render Image if we have a valid actualUri and it hasn't failed to load
  if (actualUri && !imageFailed) {
    if (typeof actualUri === 'string' && actualUri.trim() !== '' && (actualUri.startsWith('http') || actualUri.startsWith('data:') || actualUri.startsWith('file:') || actualUri.startsWith('blob:'))) {
      const optimizedUri = getOptimizedCloudinaryUrl(actualUri, dimension * 2);
      return (
        <Image
          source={{ uri: optimizedUri }}
          style={[imageStyle, style as ImageStyle]}
          accessibilityRole="image"
          onError={() => setImageFailed(true)}
        />
      );
    }
  }

  const finalFallback = cachedUser?.fullName || fallback || '?';
  const initials = finalFallback
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?';

  return (
    <View style={[styles.fallback, containerStyle, style]} accessibilityRole="image">
      <Text style={[styles.initials, { fontSize }]}>{initials}</Text>
    </View>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  fallback: {
    backgroundColor: theme.colors.primary + '33',
    alignItems: 'center', justifyContent: 'center',
  },
  initials: { color: theme.colors.primary, fontWeight: '700' },
}));

export default Avatar;
