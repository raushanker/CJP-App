import React, {  useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { makeStyles, useAppTheme } from '../../../core/theme';
import type { AuthStackParamList } from '../../../shared/types';
import { useAuthStore } from '../../../store/useAuthStore';

type SplashNav = NativeStackNavigationProp<AuthStackParamList, 'Splash'>;

const SplashScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<SplashNav>();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  // Animations
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineTranslateY = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    // Logo scale + fade in
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 4,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Tagline fades in after logo
    const taglineTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(taglineTranslateY, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    }, 600);

    // Navigate after 2s total
    const navTimer = setTimeout(() => {
      if (isAuthenticated) {
        navigation.replace('Login'); // will be intercepted by RootNavigator
      } else {
        navigation.replace('Login');
      }
    }, 2000);

    return () => {
      clearTimeout(taglineTimer);
      clearTimeout(navTimer);
    };
  }, [isAuthenticated, logoOpacity, logoScale, navigation, taglineOpacity, taglineTranslateY]);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <Animated.Image
        source={require('../../../../assets/cjp-logo.png')}
        style={[
          styles.logo,
          {
            opacity: logoOpacity,
            transform: [{ scale: logoScale }],
            resizeMode: 'contain',
          },
        ]}
      />

      <Animated.Text
        style={[
          styles.tagline,
          {
            opacity: taglineOpacity,
            transform: [{ translateY: taglineTranslateY }],
          },
        ]}
      >
        Voice of the Lazy & Unemployed
      </Animated.Text>
    </View>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.isDark ? '#0B0B0B' : '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 200,
    height: 200,
  },
  tagline: {
    fontSize: 18,
    color: theme.colors.secondary,
    marginTop: 12,
    letterSpacing: 2,
    fontWeight: '500',
  },
}));

export default SplashScreen;
