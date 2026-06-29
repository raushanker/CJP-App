import React, { useState, useEffect, useRef } from 'react';

import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  Image,
  TextInput,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import type { AuthStackParamList } from '../../../shared/types';
import { auth, db } from '../../../core/firebase';
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, signInWithCredential } from 'firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

GoogleSignin.configure({
  webClientId: '227844119415-0i0ebvdokmntj1jcp57v6vfelc1bta5r.apps.googleusercontent.com',
});
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { useAuthStore } from '../../../store/useAuthStore';
import { useThemeStore } from '../../../store/useThemeStore';
import { useLanguageStore } from '../../../store/useLanguageStore';
import { showToast } from '../../../shared/components/Toast';
import { makeStyles, useAppTheme } from '../../../core/theme';

type LoginNav = NativeStackNavigationProp<AuthStackParamList, 'Login'>;

const LoginScreen: React.FC = () => {
  const navigation = useNavigation<LoginNav>();
  const theme = useAppTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const buttonFade = useRef(new Animated.Value(0)).current;
  const buttonSlide = useRef(new Animated.Value(15)).current;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showEmailLogin, setShowEmailLogin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { setUser, setAuthenticated } = useAuthStore();
  const { themePreference, setThemePreference } = useThemeStore();
  const { language, setLanguage } = useLanguageStore();

  const toggleTheme = () => {
    setThemePreference(themePreference === 'dark' ? 'light' : 'dark');
  };

  const toggleLanguage = () => {
    const newLang = language === 'en' ? 'hi' : 'en';
    setLanguage(newLang);
    showToast(newLang === 'hi' ? 'भाषा हिंदी में बदल गई है' : 'Language changed to English', 'success');
  };

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(buttonFade, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.timing(buttonSlide, { toValue: 0, duration: 500, useNativeDriver: true }),
      ]),
    ]).start();
  }, [fadeAnim, slideAnim, buttonFade, buttonSlide]);

  const handleEmailSignIn = async () => {
    if (!email || !password) {
      setErrorMsg('Please enter email and password.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      let finalEmail = email.trim();
      // If no @ is present, assume it might be a phone number
      if (!finalEmail.includes('@')) {
        const usersRef = collection(db, 'users');
        const q = query(usersRef, where('mobileNumber', '==', finalEmail));
        const querySnapshot = await getDocs(q);
        
        if (!querySnapshot.empty) {
          finalEmail = querySnapshot.docs[0].data().email;
        } else {
          setErrorMsg('No account found with this phone number.');
          setLoading(false);
          return;
        }
      }

      const userCredential = await signInWithEmailAndPassword(auth, finalEmail, password);
      const userDoc = await getDoc(doc(db, 'users', userCredential.user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setUser({ id: userCredential.user.uid, ...userData } as any);
        setAuthenticated(true);
        showToast('Login successful! Welcome back.', 'success');
        navigation.navigate('Main' as any);
      } else {
        setUser({ id: userCredential.user.uid, email: userCredential.user.email || '' } as any);
        setAuthenticated(true);
        navigation.navigate('CompleteProfile', { isFirstTime: true });
      }
    } catch (error: any) {
      let msg = 'Login failed. Please try again.';
      if (error.code === 'auth/user-not-found') msg = 'No account found with this email.';
      else if (error.code === 'auth/wrong-password') msg = 'Incorrect password. Please try again.';
      else if (error.code === 'auth/invalid-email') msg = 'Invalid email address.';
      else if (error.code === 'auth/invalid-credential') msg = 'Invalid credentials.';
      else if (error.code === 'auth/too-many-requests') msg = 'Too many attempts. Try again later.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setErrorMsg('');
    try {
      let firebaseUser;
      
      if (Platform.OS === 'web') {
        const provider = new GoogleAuthProvider();
        provider.addScope('email');
        provider.addScope('profile');
        provider.setCustomParameters({ prompt: 'select_account' });
        const result = await signInWithPopup(auth, provider);
        firebaseUser = result.user;
      } else {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        try {
          await GoogleSignin.signOut();
        } catch (e) {
          // Ignore error if not previously signed in
        }
        const userInfo: any = await GoogleSignin.signIn();
        const idToken = userInfo.data?.idToken || userInfo.idToken;
        
        if (!idToken) {
          throw new Error('No ID token found');
        }
        
        const googleCredential = GoogleAuthProvider.credential(idToken);
        const result = await signInWithCredential(auth, googleCredential);
        firebaseUser = result.user;
      }

      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const userData = userDoc.data();
        setUser({ id: firebaseUser.uid, ...userData } as any);
        setAuthenticated(true);
        showToast('Google sign-in successful!', 'success');
        navigation.navigate('Main' as any);
      } else {
        const newUser = {
          id: firebaseUser.uid,
          email: firebaseUser.email || '',
          fullName: firebaseUser.displayName || '',
          profilePhoto: firebaseUser.photoURL || '',
          createdAt: new Date().toISOString(),
        };
        await setDoc(userDocRef, newUser, { merge: true });
        setUser(newUser as any);
        setAuthenticated(true);
        showToast('Account created! Please complete your profile.', 'info');
        navigation.navigate('CompleteProfile', { isFirstTime: true });
      }
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      let msg = 'Google sign-in failed. Please try again.';
      if (error.code === 'auth/popup-closed-by-user' || error.message?.includes('CANCELLED') || error.code === '7') msg = 'Sign-in cancelled.';
      else if (error.code === 'auth/popup-blocked') msg = 'Popup blocked. Please allow popups.';
      else if (error.code === 'auth/unauthorized-domain') msg = 'Domain not authorized in Firebase.';
      else if (error.code === '10' || error.message?.includes('DEVELOPER_ERROR')) msg = 'Configuration Error (DEVELOPER_ERROR). Check SHA-1/Firebase setup.';
      else msg = `Google sign-in failed: ${error.message || error.code || 'Unknown error'}`;
      setErrorMsg(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <StatusBar style={theme.isDark ? "light" : "dark"} />
      <View style={[styles.topActions, { top: insets.top + 8 }]}>
        <TouchableOpacity onPress={toggleLanguage} style={styles.iconBtn} hitSlop={15}>
          <Ionicons name="language-outline" size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={toggleTheme} style={styles.iconBtn} hitSlop={15}>
          <Ionicons name={theme.isDark ? "sunny-outline" : "moon-outline"} size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>
      <KeyboardAwareScrollView
        style={styles.keyboardView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 150 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        bounces={false}
        enableOnAndroid={true}
        extraScrollHeight={80}
      >
          {/* Logo Section */}
          <Animated.View style={[styles.brandingContainer, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.logoCircle}>
              <Image source={require('../../../../assets/cjp-logo.png')} style={styles.logoImage} />
            </View>
            <Text style={styles.appName}>CJP</Text>
            <Text style={styles.tagline}>Voice of the Lazy & Unemployed</Text>
          </Animated.View>

          {/* Form Card */}
          <Animated.View style={[styles.formCard, { opacity: buttonFade, transform: [{ translateY: buttonSlide }] }]}>
            <Text style={styles.welcomeText}>{language === 'hi' ? 'स्वागत है' : 'Welcome to'}</Text>
            <Text style={styles.subtitleText}>{language === 'hi' ? 'कॉकरोच वर्ल्ड! 🪳' : 'Cockroach world! 🪳'}</Text>

            {/* Error Message (Always Visible) */}
            {errorMsg ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle" size={16} color={theme.colors.error} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            {showEmailLogin ? (
              <>
                {/* Email Input */}
                <View style={styles.inputWrapper}>
                  <Ionicons name="mail-outline" size={20} color={theme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder={language === 'hi' ? 'ईमेल या फोन' : 'Email or Phone'}
                    placeholderTextColor={theme.colors.textSecondary}
                    value={email}
                    onChangeText={(t) => { setEmail(t); setErrorMsg(''); }}
                    keyboardType="default"
                    autoCapitalize="none"
                  />
                </View>

                {/* Password Input */}
                <View style={styles.inputWrapper}>
                  <Ionicons name="lock-closed-outline" size={20} color={theme.colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder={language === 'hi' ? 'पासवर्ड' : 'Password'}
                    placeholderTextColor={theme.colors.textSecondary}
                    value={password}
                    onChangeText={(t) => { setPassword(t); setErrorMsg(''); }}
                    secureTextEntry={!showPassword}
                  />
                  <Pressable
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={10}
                    style={styles.eyeIcon}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                      size={20}
                      color={theme.colors.textSecondary}
                    />
                  </Pressable>
                </View>


                {/* Login Button */}
                <Pressable
                  style={({ pressed }) => [styles.loginButton, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }, (loading || googleLoading) && { opacity: 0.6 }]}
                  onPress={handleEmailSignIn}
                  disabled={loading || googleLoading}
                >
                  {loading ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.loginButtonText}>{language === 'hi' ? 'लॉग इन' : 'Log In'}</Text>
                  )}
                </Pressable>

                {/* Divider */}
                <View style={styles.divider}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>{language === 'hi' ? 'या' : 'OR'}</Text>
                  <View style={styles.dividerLine} />
                </View>
              </>
            ) : null}

            {/* Google Button */}
            <Pressable
              style={({ pressed }) => [styles.googleButton, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }, googleLoading && { opacity: 0.6 }]}
              onPress={handleGoogleSignIn}
              disabled={loading || googleLoading}
            >
              {googleLoading ? (
                <ActivityIndicator color={theme.colors.primary} style={{ marginRight: 10 }} />
              ) : (
                <Ionicons name="logo-google" size={20} color={theme.colors.primary} style={styles.googleIcon} />
              )}
              <Text style={styles.googleButtonText}>
                {googleLoading ? (language === 'hi' ? 'साइन इन हो रहा है...' : 'Signing in...') : (language === 'hi' ? 'Google के साथ साइन इन करें' : 'Sign in with Google')}
              </Text>
            </Pressable>

            {/* Toggle Email Login Link */}
            {!showEmailLogin && (
              <Pressable
                style={styles.toggleLoginContainer}
                onPress={() => setShowEmailLogin(true)}
              >
                <Text style={styles.toggleLoginText}>{language === 'hi' ? 'पहले से सदस्य हैं?' : 'Already a member?'}</Text>
              </Pressable>
            )}
          </Animated.View>

          {/* Terms */}
          <Animated.View style={[styles.termsContainer, { opacity: buttonFade }]}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
              <Text style={styles.terms}>{language === 'hi' ? 'साइन इन करके, आप हमारी ' : 'By signing in, you agree to our '}</Text>
              <TouchableOpacity hitSlop={8} onPress={() => navigation.navigate('TermsAndConditions' as any)}>
                <Text style={[styles.terms, styles.termsLink]}>{language === 'hi' ? 'सेवा की शर्तें' : 'Terms of Service'}</Text>
              </TouchableOpacity>
              <Text style={styles.terms}>{language === 'hi' ? ' और ' : ' and '}</Text>
              <TouchableOpacity hitSlop={8} onPress={() => navigation.navigate('PrivacyPolicy' as any)}>
                <Text style={[styles.terms, styles.termsLink]}>{language === 'hi' ? 'गोपनीयता नीति' : 'Privacy Policy'}</Text>
              </TouchableOpacity>
              {language === 'hi' && <Text style={styles.terms}> से सहमत होते हैं</Text>}
            </View>
          </Animated.View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.md,
  },
  topActions: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    gap: 16,
    zIndex: 10,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    ...theme.shadows.subtle,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },

  /* Branding */
  brandingContainer: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    width: '100%',
    maxWidth: 420,
  },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.cardLarge,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  logoImage: {
    width: 80,
    height: 80,
    resizeMode: 'contain',
  },
  appName: {
    ...theme.typography.heading1,
    color: theme.colors.primary,
    letterSpacing: 4,
    marginBottom: 4,
  },
  tagline: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    letterSpacing: 0.5,
    fontWeight: '500',
  },

  /* Form Card */
  formCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    padding: theme.spacing.xl,
    width: '100%',
    maxWidth: 420,
    ...theme.shadows.cardLarge,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  welcomeText: {
    fontSize: 18,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 4,
  },
  subtitleText: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.colors.primary,
    marginBottom: theme.spacing.xl,
    letterSpacing: -0.5,
  },

  /* Input */
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.md,
    height: 52,
  },
  inputIcon: {
    marginRight: 10,
  },
  eyeIcon: {
    marginLeft: 10,
    padding: 2,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: theme.colors.text,
    outlineStyle: 'none' as any,
  },

  /* Error */
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.error + '1A',
    borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    gap: 8,
    borderWidth: 1,
    borderColor: theme.colors.error + '4D',
  },
  errorText: {
    color: theme.colors.error,
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },

  /* Buttons */
  loginButton: {
    backgroundColor: theme.colors.primary,
    height: 52,
    borderRadius: theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  /* Divider */
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  dividerText: {
    color: theme.colors.textSecondary,
    marginHorizontal: 14,
    fontSize: 13,
    fontWeight: '600',
  },

  /* Google */
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    height: 52,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  googleIcon: {
    marginRight: 10,
  },
  googleButtonText: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '600',
  },

  /* Terms */
  termsContainer: {
    width: '100%',
    maxWidth: 420,
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  terms: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  termsLink: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  toggleLoginContainer: {
    marginTop: theme.spacing.lg,
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
  },
  toggleLoginText: {
    fontSize: 15,
    color: theme.colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
}));

export default LoginScreen;
