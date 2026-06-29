import React, { useEffect } from 'react';
import { Text, View, type TextProps } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useUserCacheStore } from '../../store/useUserCacheStore';
import { useAuthStore } from '../../store/useAuthStore';

export interface UserNameProps extends TextProps {
  userId?: string | null;
  fallbackName?: string;
  showUsername?: boolean; // If true, shows @username instead of fullName
}

export const UserName: React.FC<UserNameProps> = ({ 
  userId, 
  fallbackName = 'User', 
  showUsername = false,
  ...textProps 
}) => {
  const cachedUser = useUserCacheStore(state => userId ? state.users[userId] : undefined);
  const fetchUser = useUserCacheStore(state => state.fetchUser);

  useEffect(() => {
    if (userId && (!cachedUser || cachedUser.isAdmin === undefined)) {
      fetchUser(userId);
    }
  }, [userId, cachedUser?.isAdmin, fetchUser]);

  let displayText = fallbackName;
  let isVerified = false;
  let isAdmin = false;

  if (cachedUser) {
    isVerified = !!cachedUser.isVerified;
    isAdmin = !!cachedUser.isAdmin;
    if (showUsername && cachedUser.username) {
      displayText = `@${cachedUser.username}`;
    } else if (cachedUser.fullName) {
      displayText = cachedUser.fullName;
    }
  }

  // Fallback to authUser if this is the current user's own name and cache is stale
  const authUser = useAuthStore.getState().user;
  if (authUser && authUser.id === userId) {
    if (authUser.isVerified) isVerified = true;
    if (authUser.isAdmin) isAdmin = true;
  }

  return (
    <Text {...textProps}>
      {displayText}
      {!showUsername && (isVerified || isAdmin) ? (
        <Text> <MaterialIcons name="verified" size={14} color="#1DA1F2" style={{ top: 2 }} /></Text>
      ) : null}
    </Text>
  );
};

export default UserName;
