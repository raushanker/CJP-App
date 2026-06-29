import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { makeStyles, useAppTheme } from '../core/theme';
import type { AuthStackParamList } from '../shared/types';

import SplashScreen from '../features/auth/screens/SplashScreen';
import LoginScreen from '../features/auth/screens/LoginScreen';
import CompleteProfileScreen from '../features/auth/screens/CompleteProfileScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

const AuthStack: React.FC = () => {
  const theme = useAppTheme();
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.isDark ? '#0B0B0B' : '#FFFFFF' },
        animation: 'fade',
      }}
    >
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen
        name="CompleteProfile"
        component={CompleteProfileScreen}
        options={{ animation: 'slide_from_right' }}
      />
    </Stack.Navigator>
  );
};

export default AuthStack;
