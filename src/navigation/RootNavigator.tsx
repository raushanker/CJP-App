import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../core/theme';
import { useAuthStore } from '../store/useAuthStore';
import { Linking, Platform, View, ActivityIndicator } from 'react-native';
import * as Notifications from 'expo-notifications';

// Navigators
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';

// Modal / Detail Screens
import NotificationScreen from '../features/home/screens/NotificationScreen';
import SearchScreen from '../features/home/screens/SearchScreen';
import WebViewBrowserScreen from '../features/home/screens/WebViewBrowserScreen';
import CampaignDetailScreen from '../features/campaigns/screens/CampaignDetailScreen';
import CreateCampaignScreen from '../features/campaigns/screens/CreateCampaignScreen';
import PetitionsScreen from '../features/petitions/screens/PetitionsScreen';
import PetitionDetailScreen from '../features/petitions/screens/PetitionDetailScreen';
import CreatePetitionScreen from '../features/petitions/screens/CreatePetitionScreen';
import EventDetailScreen from '../features/events/screens/EventDetailScreen';
import CreateEventScreen from '../features/events/screens/CreateEventScreen';
import VolunteerDashboardScreen from '../features/volunteer/screens/VolunteerDashboardScreen';
import MembershipCardScreen from '../features/profile/screens/MembershipCardScreen';
import SettingsScreen from '../features/profile/screens/SettingsScreen';
import HelpCenterScreen from '../features/profile/screens/HelpCenterScreen';
import EditProfileScreen from '../features/auth/screens/CompleteProfileScreen';
import QRScannerScreen from '../features/profile/screens/QRScannerScreen';
import AdminDashboardScreen from '../features/admin/screens/AdminDashboardScreen';
import PrivacyPolicyScreen from '../features/profile/screens/PrivacyPolicyScreen';
import TermsAndConditionsScreen from '../features/profile/screens/TermsAndConditionsScreen';
import ErrorScreen from '../shared/screens/ErrorScreen';
import AboutScreen from '../features/home/screens/AboutScreen';
import PostDetailScreen from '../features/home/screens/PostDetailScreen';
import ChatRoomScreen from '../features/chat/screens/ChatRoomScreen';

type RootParamList = {
  Auth: undefined;
  Main: undefined;
  PostDetail: { postId: string };
  Notifications: undefined;
  Search: undefined;
  WebViewBrowser: { url: string; title?: string };
  CampaignDetail: { campaignId: string };
  CreateCampaign: undefined;
  Petitions: undefined;
  PetitionDetail: { petitionId: string };
  CreatePetition: undefined;
  EventDetail: { eventId: string };
  CreateEvent: undefined;
  Volunteer: undefined;
  VolunteerDashboard: undefined;
  MemberCard: undefined;
  Settings: undefined;
  HelpCenter: undefined;
  NotificationSettings: undefined;
  EditProfile: undefined;
  QRScanner: undefined;
  AdminDashboard: undefined;
  PrivacyPolicy: undefined;
  TermsAndConditions: undefined;
  About: undefined;
  Error: { title?: string; message?: string; isNetwork?: boolean };
  ChatRoom: undefined;
  Splash: undefined;
};

const Stack = createNativeStackNavigator<RootParamList>();

const SplashScreenComponent = () => {
  const theme = useAppTheme();
  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background, justifyContent: 'center', alignItems: 'center' }}>
      <ActivityIndicator size="large" color={theme.colors.primary} />
    </View>
  );
};

const RootNavigator: React.FC = () => {
  const theme = useAppTheme();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const isLoading = useAuthStore(state => state.isLoading);

  const CJPDarkTheme = {
    ...DefaultTheme,
    dark: theme.isDark,
    colors: {
      ...DefaultTheme.colors,
      primary: theme.colors.primary,
      background: theme.colors.background,
      card: theme.colors.surface,
      text: theme.colors.text,
      border: theme.colors.border,
      notification: theme.colors.primary,
    },
  };

  const linking: any = {
    prefixes: ['cjp://', 'https://cockroachjantaparty.com', 'https://www.cockroachjantaparty.com'],
    config: {
      screens: {
        CampaignDetail: 'campaigns/:campaignId',
        PetitionDetail: 'petitions/:petitionId',
        EventDetail: 'events/:eventId',
        Auth: {
          path: 'auth',
          screens: {
            Login: 'Login',
          },
        },
        Main: {
          path: '',
          screens: {
            Home: '',
            Events: 'events',
            Campaigns: 'campaigns',
            Create: 'create',
            Profile: 'profile'
          }
        }
      },
    },
    async getInitialURL() {
      // Check if app was opened from a deep link
      const url = await Linking.getInitialURL();
      if (url != null) return url;

      // Check if app was opened from a push notification (Terminated State)
      if (Platform.OS !== 'web') {
        const response = await Notifications.getLastNotificationResponseAsync();
        const link = response?.notification.request.content.data?.link;
        if (link) {
          return `cjp://${link}`;
        }
      }
      return null;
    },
    subscribe(listener: (url: string) => void) {
      const onReceiveURL = ({ url }: { url: string }) => listener(url);
      const linkingSubscription = Linking.addEventListener('url', onReceiveURL);
      let subscription: Notifications.Subscription | undefined;

      if (Platform.OS !== 'web') {
        // Listen to incoming links from push notifications (Background State)
        subscription = Notifications.addNotificationResponseReceivedListener(response => {
          const link = response.notification.request.content.data?.link;
          if (link) {
            listener(`cjp://${link}`);
          } else {
            listener(`cjp://notifications`); // default fallback
          }
        });
      }

      return () => {
        linkingSubscription.remove();
        subscription?.remove();
      };
    },
  };

  return (
    <NavigationContainer theme={CJPDarkTheme} linking={linking}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        {isLoading ? (
          <Stack.Screen name="Splash" component={SplashScreenComponent} />
        ) : isAuthenticated ? (
          <Stack.Group>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="PostDetail" component={PostDetailScreen} options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="Notifications" component={NotificationScreen} options={{ animation: 'slide_from_right' }} />
            <Stack.Screen name="Search" component={SearchScreen} options={{ animation: 'slide_from_bottom' }} />
            <Stack.Screen name="WebViewBrowser" component={WebViewBrowserScreen} />
            <Stack.Screen name="CampaignDetail" component={CampaignDetailScreen} />
            <Stack.Screen name="CreateCampaign" component={CreateCampaignScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="HelpCenter" component={HelpCenterScreen} />
            <Stack.Screen name="Petitions" component={PetitionsScreen} />
            <Stack.Screen name="PetitionDetail" component={PetitionDetailScreen} />
            <Stack.Screen name="CreatePetition" component={CreatePetitionScreen} />
            <Stack.Screen name="EventDetail" component={EventDetailScreen} />
            <Stack.Screen name="CreateEvent" component={CreateEventScreen} />
            <Stack.Screen name="VolunteerDashboard" component={VolunteerDashboardScreen} />
            <Stack.Screen name="MemberCard" component={MembershipCardScreen} />
            <Stack.Screen name="EditProfile" component={EditProfileScreen} />
            <Stack.Screen name="QRScanner" component={QRScannerScreen} />
            <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
            <Stack.Screen 
              name="ChatRoom" 
              component={ChatRoomScreen} 
              options={{ title: 'Chat Room' }} 
            />
          </Stack.Group>
        ) : (
          <Stack.Group>
            <Stack.Screen name="Auth" component={AuthStack} options={{ contentStyle: { backgroundColor: theme.isDark ? '#0B0B0B' : '#FFFFFF' } }} />
          </Stack.Group>
        )}
        
        {/* Common Screens accessible to both authenticated and unauthenticated users */}
        <Stack.Group>
          <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
          <Stack.Screen name="TermsAndConditions" component={TermsAndConditionsScreen} />
          <Stack.Screen name="About" component={AboutScreen} />
          <Stack.Screen name="Error" component={ErrorScreen as any} />
        </Stack.Group>
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
