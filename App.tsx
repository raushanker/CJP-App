import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import RootNavigator from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/useAuthStore';
import { useNotificationStore } from './src/store/useNotificationStore';
import { ToastProvider } from './src/shared/components/Toast';
import { GlobalErrorBoundary } from './src/core/GlobalErrorBoundary';
import * as SplashScreen from 'expo-splash-screen';
import { getCrashlytics, setCrashlyticsCollectionEnabled } from './src/core/nativeFirebase';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';


// Configure Expo notifications behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});
// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();



export default function App() {
  const initAuthListener = useAuthStore(state => state.initAuthListener);
  const isLoading = useAuthStore(state => state.isLoading);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  useEffect(() => {
    initAuthListener();
    const unsubNotifs = useNotificationStore.getState().initNotificationsListener();
    if (Platform.OS !== 'web') {
      setCrashlyticsCollectionEnabled(getCrashlytics(), true);
    }
    
    return () => {
      unsubNotifs();
    };
  }, [initAuthListener]);

  // Request notification permissions and save token when authenticated
  useEffect(() => {
    if (Platform.OS !== 'web' && isAuthenticated) {
      let isMounted = true;
      let tokenSubscription: any = null;

      const setupExpoPush = async () => {
        if (!Device.isDevice) {
          console.log('Must use physical device for Push Notifications');
          return;
        }

        try {
          const { status: existingStatus } = await Notifications.getPermissionsAsync();
          let finalStatus = existingStatus;
          
          if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
          }
          
          if (finalStatus !== 'granted') {
            console.log('Failed to get push token for push notification!');
            return;
          }

          // Generate Expo Push Token (Requires EAS project ID for standalone apps)
          const projectId =
            Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
            
          const tokenData = await Notifications.getExpoPushTokenAsync({
            projectId,
          });
          
          if (isMounted) {
            await useAuthStore.getState().updateExpoPushToken(tokenData.data);
          }
        } catch (error) {
          console.log('Error getting push token:', error);
        }
      };

      setupExpoPush();
      
      // Note: Expo doesn't have an exact equivalent to FCM's onTokenRefresh out of the box, 
      // but getting the token on app load usually suffices. You can handle refreshing if needed.

      return () => {
        isMounted = false;
      };
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isLoading) {
      // Hide the splash screen once we know the user's auth state
      SplashScreen.hideAsync();
    }
  }, [isLoading]);

  // Remove blue focus outline on web
  useEffect(() => {
    if (Platform.OS === 'web') {
      const style = document.createElement('style');
      style.textContent = `
        input, textarea, select, button, [contenteditable], [tabindex] {
          outline: none !important;
          -webkit-tap-highlight-color: transparent !important;
        }
        input:focus, textarea:focus, select:focus {
          outline: none !important;
          box-shadow: none !important;
        }
        * { -webkit-tap-highlight-color: transparent; }
      `;
      document.head.appendChild(style);
      return () => { document.head.removeChild(style); };
    }
  }, []);

  return (
    <GlobalErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <ToastProvider>
            <StatusBar style="light" />
            <RootNavigator />
          </ToastProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </GlobalErrorBoundary>
  );
}
