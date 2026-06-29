import React from 'react';
import { StyleSheet, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useAppTheme } from '../core/theme';
import type { MainTabParamList } from '../shared/types';

// Real Screen Imports
import HomeScreen from '../features/home/screens/HomeScreen';
import CampaignsScreen from '../features/campaigns/screens/CampaignsScreen';
import CreateScreen from '../features/create/screens/CreateScreen';
import EventsScreen from '../features/events/screens/EventsScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

type TabIconName = React.ComponentProps<typeof Ionicons>['name'];

interface TabConfig {
  name: keyof MainTabParamList;
  component: React.ComponentType<any>;
  label: string;
  iconFocused: TabIconName;
  iconDefault: TabIconName;
}

const tabs: TabConfig[] = [
  { name: 'Home', component: HomeScreen, label: 'Home', iconFocused: 'home', iconDefault: 'home-outline' },
  { name: 'Campaigns', component: CampaignsScreen, label: 'Campaigns', iconFocused: 'megaphone', iconDefault: 'megaphone-outline' },
  { name: 'Create', component: CreateScreen, label: 'Create', iconFocused: 'add-circle', iconDefault: 'add-circle' },
  { name: 'Events', component: EventsScreen, label: 'Events', iconFocused: 'calendar', iconDefault: 'calendar-outline' },
  { name: 'Profile', component: ProfileScreen, label: 'Profile', iconFocused: 'person', iconDefault: 'person-outline' },
];

import { useAuthStore } from '../store/useAuthStore';
import { useTranslation } from '../core/i18n';
import { useAdminSecurity } from '../core/hooks/useAdminSecurity';

const MainTabs: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { isAuthenticated, user } = useAuthStore();
  const { t } = useTranslation();
  
  // Keep admin security listener active globally
  useAdminSecurity();
  const insets = useSafeAreaInsets();

  // Calculate dynamic bottom padding based on device's safe area (navigation bar/home indicator)
  const bottomPadding = insets.bottom > 0 ? insets.bottom + 4 : theme.spacing.md;
  const tabHeight = 60 + bottomPadding;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: [styles.tabBar, { height: tabHeight, paddingBottom: bottomPadding }],
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarItemStyle: styles.tabBarItem,
      }}
    >
      {tabs.map((tab) => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            tabBarLabel: t(tab.label),
            tabBarIcon: ({ focused, size }) => {
              if (tab.name === 'Create') {
                return (
                  <View style={styles.fabContainer}>
                    <Ionicons name="add" size={32} color="#FFFFFF" />
                  </View>
                );
              }
              return (
                <Ionicons
                  name={focused ? tab.iconFocused : tab.iconDefault}
                  size={size}
                  color={focused ? theme.colors.primary : theme.colors.textSecondary}
                />
              );
            },
          }}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              if (tab.name === 'Create' && !isAuthenticated) {
                e.preventDefault();
                (navigation as any).navigate('Auth');
              }
            },
          })}
        />
      ))}
    </Tab.Navigator>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  tabBar: {
    backgroundColor: theme.colors.surface,
    borderTopColor: theme.colors.border,
    borderTopWidth: 1,
    paddingTop: theme.spacing.xs,
    elevation: 12,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  tabBarLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.2 },
  tabBarItem: { paddingTop: 2 },
  fabContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20, // push it up slightly
    elevation: 4,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
}));

export default MainTabs;
