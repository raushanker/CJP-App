import React, { useState, useCallback, useEffect, useRef } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import { Alert, View, Text, StyleSheet, ScrollView, Platform, TouchableOpacity, Pressable, ActivityIndicator, Modal, TouchableWithoutFeedback, Linking, KeyboardAvoidingView, TextInput, FlatList } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Input, Avatar, SearchableSelectModal, DOBPickerModal } from '../../../shared/components';
import { useAuthStore } from '../../../store/useAuthStore';
import { useUserCacheStore } from '../../../store/useUserCacheStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { INDIA_STATES_DISTRICTS } from '../../../shared/data/indiaStates';
import { COUNTRIES } from '../../../core/constants/countries';
import { auth, db } from '../../../core/firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { updatePassword } from 'firebase/auth';
import { showToast } from '../../../shared/components/Toast';
import { uploadImage } from '../../../core/cloudinary';

const CompleteProfileScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  
  const { user, setUser, setAuthenticated, updateProfile } = useAuthStore();
  const route = useRoute<any>();
  const isFirstTime = route.params?.isFirstTime === true;
  
  const insets = useSafeAreaInsets();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [username, setUsername] = useState((user as any)?.username || '');
  const [countryCode, setCountryCode] = useState((user as any)?.countryCode || '+91');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || '');
  const [state, setState] = useState(user?.state || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [otherDistrict, setOtherDistrict] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth || '');
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || '');
  const [password, setPassword] = useState('');
  const [pronoun, setPronoun] = useState(user?.pronoun || 'Prefer not to say');
  const [headline, setHeadline] = useState(user?.headline || '');
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showStatePicker, setShowStatePicker] = useState(false);
  const [showDistrictPicker, setShowDistrictPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showPronounPicker, setShowPronounPicker] = useState(false);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState('');

  const pronounOptions = ['He/Him', 'She/Her', 'They', 'Other'];
  const stateOptions = Object.keys(INDIA_STATES_DISTRICTS).sort();
  const districtOptions = state ? INDIA_STATES_DISTRICTS[state] || ['Other'] : [];

  const filteredCountries = React.useMemo(() => {
    let result = COUNTRIES;
    if (countrySearch) {
      const q = countrySearch.toLowerCase();
      result = COUNTRIES.filter(c => c.name.toLowerCase().includes(q) || c.dial_code.includes(q) || c.code.toLowerCase().includes(q));
    }
    const india = result.find(c => c.code === 'IN');
    const others = result.filter(c => c.code !== 'IN');
    return india ? [india, ...others] : others;
  }, [countrySearch]);

  // Snapshot of user's saved values at mount — used to detect unsaved changes
  const originalValuesRef = useRef({
    fullName: user?.fullName || '',
    username: (user as any)?.username || '',
    countryCode: (user as any)?.countryCode || '+91',
    mobileNumber: user?.mobileNumber || '',
    state: user?.state || '',
    district: user?.district || '',
    dateOfBirth: user?.dateOfBirth || '',
    profilePhoto: user?.profilePhoto || '',
    pronoun: user?.pronoun || 'Prefer not to say',
    headline: user?.headline || '',
  });
  const isSavedRef = useRef(false);

  // Unsaved changes guard — intercepts back button, swipe, and header back
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (isSubmitting || isSavedRef.current) return;

      const orig = originalValuesRef.current;
      const isDirty =
        fullName !== orig.fullName ||
        username !== orig.username ||
        countryCode !== orig.countryCode ||
        mobileNumber !== orig.mobileNumber ||
        state !== orig.state ||
        district !== orig.district ||
        dateOfBirth !== orig.dateOfBirth ||
        profilePhoto !== orig.profilePhoto ||
        pronoun !== orig.pronoun ||
        headline !== orig.headline ||
        password.length > 0;

      if (!isDirty) return;

      e.preventDefault();
      Alert.alert(
        'Discard changes?',
        'You have unsaved profile changes. Are you sure you want to leave?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.dispatch(e.data.action),
          },
        ],
      );
    });
    return unsubscribe;
  }, [navigation, isSubmitting, fullName, username, countryCode, mobileNumber, state, district, dateOfBirth, profilePhoto, pronoun, headline, password]);

  const handleNameChange = (text: string) => {
    let cleaned = text.replace(/[^a-zA-Z\s]/g, '');
    const words = cleaned.trim().split(/\s+/);
    if (words.length > 4) {
      cleaned = words.slice(0, 4).join(' ');
    }
    const capitalized = cleaned.replace(/\b\w/g, c => c.toUpperCase());
    setFullName(capitalized);
  };

  const handleMobileChange = (text: string) => {
    let cleaned = text.replace(/[^0-9]/g, '');
    if (countryCode === '+91') {
      cleaned = cleaned.slice(0, 10);
    } else {
      cleaned = cleaned.slice(0, 15);
    }
    setMobileNumber(cleaned);
  };

  const formatDOB = (text: string) => {
    if (text.length < dateOfBirth.length) {
      setDateOfBirth(text);
      return;
    }
    let cleaned = text.replace(/[^0-9]/g, '');
    if (cleaned.length > 8) cleaned = cleaned.slice(0, 8);

    let formatted = '';
    if (cleaned.length >= 1) {
      formatted += cleaned.slice(0, 4);
    }
    if (cleaned.length >= 5) {
      let m = cleaned.slice(4, 6);
      if (m.length === 2) {
        if (parseInt(m, 10) > 12) m = '12';
        if (m === '00') m = '01';
      }
      formatted += '/' + m;
      cleaned = cleaned.slice(0, 4) + m + cleaned.slice(6);
    }
    if (cleaned.length >= 7) {
      let d = cleaned.slice(6, 8);
      if (d.length === 2) {
        if (parseInt(d, 10) > 31) d = '31';
        if (d === '00') d = '01';
      }
      formatted += '/' + d;
    }
    setDateOfBirth(formatted);
  };

  const handleDateChange = (dateString: string) => {
    setDateOfBirth(dateString);
    setShowDatePicker(false);
  };

  const handlePickImage = async () => {
    try {
      const permResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permResult.granted) {
        showToast('Camera roll permission is needed to update profile picture.', 'warning');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setProfilePhoto(result.assets[0].uri);
        showToast('Photo selected! It will be uploaded when you save.', 'info');
      }
    } catch (error) {
      showToast('Failed to pick image. Please try again.', 'error');
    }
  };

  const handleBack = () => {
    if (isFirstTime) {
      // First time user — skip takes them to main
      handleSkip();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      navigation.navigate('Main');
    }
  };

  const handleSkip = () => {
    // Set authenticated and go to main screen without completing profile
    setAuthenticated(true);
    showToast('You can complete your profile later from Settings.', 'info');
    // Navigate to main — reset the stack
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main' }],
    });
  };

  const handleSubmit = useCallback(async () => {
    // Validation
    const newErrors: Record<string, string> = {};

    if (!fullName.trim()) newErrors.fullName = 'Please enter your full name.';

    if (!mobileNumber.trim()) {
      newErrors.mobileNumber = 'Please enter your mobile number.';
    } else if (countryCode === '+91' && mobileNumber.length !== 10) {
      newErrors.mobileNumber = 'Please enter a valid 10-digit mobile number.';
    } else if (countryCode !== '+91' && mobileNumber.length < 5) {
      newErrors.mobileNumber = 'Please enter a valid mobile number.';
    } else if ('1234567890'.includes(mobileNumber) || '0123456789'.includes(mobileNumber) || '0987654321'.includes(mobileNumber)) {
      newErrors.mobileNumber = 'Mobile number cannot be a simple sequence.';
    } else if (/(\d)\1{3}/.test(mobileNumber)) {
      newErrors.mobileNumber = 'Mobile number cannot have 4 or more repeated digits.';
    }

    if (!countryCode.trim()) {
      newErrors.mobileNumber = 'Please select or enter a country code.';
    }

    if (!state) newErrors.state = 'Please select your state.';
    if (!district) newErrors.district = 'Please select your district.';

    if (dateOfBirth) {
      const dobRegex = /^\d{4}\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])$/;
      if (!dobRegex.test(dateOfBirth)) {
        newErrors.dateOfBirth = 'Date of birth must be in completely valid YYYY/MM/DD format.';
      } else {
        const [y, m, d] = dateOfBirth.split('/').map(Number);
        const dateObj = new Date(y, m - 1, d);
        if (dateObj.getFullYear() !== y || dateObj.getMonth() !== m - 1 || dateObj.getDate() !== d) {
          newErrors.dateOfBirth = 'Invalid date. Please check the calendar for the correct day and month.';
        } else {
          const currentDate = new Date();
          let age = currentDate.getFullYear() - y;
          const mDiff = currentDate.getMonth() - (m - 1);
          if (mDiff < 0 || (mDiff === 0 && currentDate.getDate() < d)) {
            age--;
          }

          if (age < 18) {
            newErrors.dateOfBirth = 'You must be at least 18 years old to use this app.';
          } else if (y < 1900) {
            newErrors.dateOfBirth = 'Year must be 1900 or later.';
          }
        }
      }
    }

    if (password) {
      const passwordRegex = /^(?=.*[A-Z])(?=(.*\d){2,})(?=.*[@#$%]).{6,}$/;
      if (!passwordRegex.test(password)) {
        newErrors.password = 'Password must meet the guidelines (min 6 chars, 1 uppercase, 2 digits, 1 special @#$%).';
      }
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      showToast('Please fix the errors below.', 'warning');
      return;
    }

    setIsSubmitting(true);

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        showToast('Authentication error. Please log in again.', 'error');
        setIsSubmitting(false);
        return;
      }

      if (password) {
        try {
          await updatePassword(currentUser, password);
        } catch (pwError: any) {
          console.warn('Failed to update password:', pwError);
          if (pwError.code === 'auth/requires-recent-login') {
             showToast('Please re-login to set a new password.', 'error');
             setIsSubmitting(false);
             return;
          }
          showToast('Failed to save password, but profile will be updated.', 'warning');
        }
      }

      // Upload profile photo to Cloudinary if it's a local URI
      let photoURL = profilePhoto;
      if (profilePhoto && (profilePhoto.startsWith('file://') || profilePhoto.startsWith('content://') || profilePhoto.startsWith('data:') || profilePhoto.startsWith('blob:'))) {
        try {
          const res = await uploadImage(profilePhoto, 'profile_photos');
          photoURL = res.secure_url;
        } catch (uploadError: any) {
          console.error('Photo upload failed:', uploadError);
          setIsSubmitting(false);
          showToast(`Profile photo upload failed: ${uploadError.message || 'Unknown error'}`, 'error');
          return;
        }
      }

      const now = new Date().toISOString();
      const profileData: Record<string, any> = {
        id: currentUser.uid,
        email: currentUser.email || '',
        fullName: fullName.trim(),
        username: username.toLowerCase().trim(),
        countryCode,
        mobileNumber: mobileNumber.trim(),
        state,
        district: district === 'Other' ? otherDistrict.trim() : district,
        dateOfBirth: dateOfBirth || '',
        pronoun,
        headline: headline.trim(),
        profilePhoto: photoURL || '',
        updatedAt: now,
      };

      // Check if this is first time (no createdAt)
      const existingDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (!existingDoc.exists() || !existingDoc.data()?.createdAt) {
        profileData.createdAt = now;
        profileData.memberSince = now;
        profileData.memberId = `CJP-${currentUser.uid.slice(0, 8).toUpperCase()}`;
        profileData.isAdmin = false;
      }

      // Save to Firestore
      await setDoc(doc(db, 'users', currentUser.uid), profileData, { merge: true });

      // Update local state
      const mergedUser = { ...(user || {}), ...profileData };
      setUser(mergedUser as any);
      setAuthenticated(true);
      
      // Instantly update the reactive UI components globally
      useUserCacheStore.getState().updateUser(currentUser.uid, profileData);

      // Update isSavedRef to prevent beforeRemove alert
      isSavedRef.current = true;
      showToast('Profile saved successfully! 🎉', 'success');

      // Navigate after a brief delay for user to see the toast
      setTimeout(() => {
        if (isFirstTime) {
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        } else {
          if (navigation.canGoBack()) {
            navigation.goBack();
          } else {
            navigation.reset({
              index: 0,
              routes: [{ name: 'Main' }],
            });
          }
        }
      }, 800);
    } catch (error: any) {
      console.error('Profile save error:', error);
      showToast(error.message || 'Failed to save profile. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  }, [fullName, username, countryCode, mobileNumber, state, district, otherDistrict, dateOfBirth, profilePhoto, password, pronoun, headline, user, setUser, setAuthenticated, navigation]);

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Custom Header with Back and Skip buttons */}
      <View style={[styles.topHeader, { paddingTop: Math.max(insets.top, 10) }]}>
        <Pressable 
          onPress={handleBack} 
          style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
          hitSlop={12}
        >
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </Pressable>
        <Text style={styles.headerTitle}>{isFirstTime ? 'Complete Profile' : 'Edit Profile'}</Text>
        {isFirstTime ? (
          <Pressable 
            onPress={handleSkip} 
            style={({ pressed }) => [styles.skipButton, pressed && { opacity: 0.6 }]}
            hitSlop={12}
          >
            <Text style={styles.skipText}>Skip</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </Pressable>
        ) : (
           <View style={{ width: 40 }} />
        )}
      </View>

      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: 150 }]}
        keyboardShouldPersistTaps="handled"
        enableOnAndroid={true}
        extraScrollHeight={80}
      >
        {isFirstTime && (
          <View style={styles.headerTextContainer}>
            <Text style={styles.title}>Welcome to CJP!</Text>
            <Text style={styles.subtitle}>Let's complete your profile to get started.</Text>
          </View>
        )}

        <TouchableOpacity style={styles.avatarWrap} onPress={handlePickImage}>
          <Avatar uri={profilePhoto} fallback={fullName.slice(0, 2).toUpperCase() || 'U'} size="xl" />
          <View style={styles.cameraIcon}>
            <Ionicons name="camera" size={16} color="#fff" />
          </View>
        </TouchableOpacity>

        <View style={styles.form}>
          <Input
            label="Full Name *"
            placeholder="E.g. Sanjeev Kumar"
            value={fullName}
            onChangeText={handleNameChange}
            icon="person-outline"
            maxLength={60}
            error={errors.fullName}
          />

          <View style={styles.pickerField}>
            <Text style={styles.pickerLabel}>Pronouns</Text>
            <TouchableOpacity
              style={styles.pickerInput}
              onPress={() => setShowPronounPicker(true)}
            >
              <Ionicons name="person-outline" size={18} color={theme.colors.textSecondary} style={{ marginRight: theme.spacing.sm }} />
              <Text style={styles.pickerValue}>
                {pronoun}
              </Text>
              <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Input
            label="Headline/Bio"
            value={headline}
            onChangeText={setHeadline}
            placeholder="E.g. Social worker, Youth member"
            icon="document-text-outline"
            maxLength={60}
          />

          <Input
            label="Mobile Number *"
            value={mobileNumber}
            onChangeText={handleMobileChange}
            placeholder={countryCode === '+91' ? "10-digit mobile number" : "Mobile number"}
            keyboardType="phone-pad"
            error={errors.mobileNumber}
            labelIcon="lock-closed"
            onLabelIconPress={() => showToast('Your mobile number is completely private and hidden from other users', 'info')}
            leftContent={
              <View style={{ flexDirection: 'row', alignItems: 'center', borderRightWidth: 1, borderRightColor: theme.colors.border }}>
                {(countryCode === '' || countryCode === '+') ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <TextInput
                      style={{ fontSize: 16, color: theme.colors.text, fontWeight: '500', paddingLeft: 12, width: 60 }}
                      value={countryCode}
                      onChangeText={(text) => {
                        if (text === '') {
                          setCountryCode('');
                          return;
                        }
                        const cleaned = '+' + text.replace(/[^0-9]/g, '');
                        setCountryCode(cleaned);
                      }}
                      keyboardType="phone-pad"
                      placeholder="+00"
                      placeholderTextColor={theme.colors.textSecondary}
                      maxLength={6}
                      autoFocus={true}
                    />
                    <TouchableOpacity onPress={() => setShowCountryPicker(true)} style={{ paddingRight: 12, paddingVertical: 12 }}>
                      <Ionicons name="chevron-down" size={14} color={theme.colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 12 }}
                    onPress={() => setShowCountryPicker(true)}
                  >
                    <Text style={{ fontSize: 16, color: theme.colors.text, fontWeight: '500' }}>{countryCode}</Text>
                    <Ionicons name="chevron-down" size={14} color={theme.colors.textSecondary} style={{ marginLeft: 4 }} />
                  </TouchableOpacity>
                )}
              </View>
            }
          />

          <View style={styles.pickerField}>
            <Text style={styles.pickerLabel}>State *</Text>
            <TouchableOpacity
              style={[styles.pickerInput, errors.state ? styles.pickerInputError : null]}
              onPress={() => setShowStatePicker(true)}
            >
              <Ionicons name="map-outline" size={18} color={theme.colors.textSecondary} style={{ marginRight: theme.spacing.sm }} />
              <Text style={[styles.pickerValue, !state && { color: theme.colors.textSecondary }]}>
                {state || 'Select state'}
              </Text>
              <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            {errors.state && <Text style={styles.inlineError}>{errors.state}</Text>}
          </View>

          <View style={styles.pickerField}>
            <Text style={styles.pickerLabel}>District *</Text>
            <TouchableOpacity
              style={[styles.pickerInput, errors.district ? styles.pickerInputError : null]}
              onPress={() => {
                if (!state) {
                  showToast('Please select a state first.', 'warning');
                  return;
                }
                setShowDistrictPicker(true);
              }}
            >
              <Ionicons name="location-outline" size={18} color={theme.colors.textSecondary} style={{ marginRight: theme.spacing.sm }} />
              <Text style={[styles.pickerValue, !district && { color: theme.colors.textSecondary }]}>
                {district || 'Select district'}
              </Text>
              <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>
            {errors.district && <Text style={styles.inlineError}>{errors.district}</Text>}
          </View>

          {district === 'Other' && (
            <Input 
              label="Type District Name *" 
              value={otherDistrict} 
              onChangeText={(text) => {
                const cleaned = text.replace(/[^a-zA-Z\s]/g, '');
                const capitalized = cleaned.replace(/\b\w/g, c => c.toUpperCase());
                setOtherDistrict(capitalized);
              }} 
              placeholder="Your custom district" 
              icon="create-outline" 
            />
          )}

          <View style={styles.datePickerContainer}>
            <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowDatePicker(true)} activeOpacity={0.7}>
              <View pointerEvents="none">
                <Input
                  label="Date of Birth *"
                  value={dateOfBirth}
                  onChangeText={formatDOB}
                  placeholder="YYYY/MM/DD"
                  keyboardType="numeric"
                  icon="calendar-outline"
                  maxLength={10}
                  error={errors.dateOfBirth}
                  labelIcon="calendar"
                  onLabelIconPress={() => setShowDatePicker(true)}
                  editable={false}
                />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.passwordContainer}>
            <Input
              label="Create Password (Optional)"
              value={password}
              onChangeText={setPassword}
              placeholder="Create password for email login"
              icon="lock-closed-outline"
              secureTextEntry
              error={errors.password}
            />
            <TouchableOpacity 
              style={styles.passwordGuidelines} 
              onPress={() => setShowPasswordModal(true)}
              activeOpacity={0.7}
            >
              <Ionicons name="information-circle-outline" size={16} color={theme.colors.primary} />
              <Text style={styles.guidelineLink}>
                View Password Guidelines
              </Text>
            </TouchableOpacity>
          </View>

          {/* Submit Button */}
          <Pressable
            onPress={handleSubmit}
            disabled={!fullName.trim() || !mobileNumber.trim() || isSubmitting}
            style={({ pressed }) => [
              styles.submitButton,
              pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
              (!fullName.trim() || !mobileNumber.trim() || isSubmitting) && styles.submitButtonDisabled,
            ]}
          >
            {isSubmitting ? (
              <View style={styles.submitButtonContent}>
                <ActivityIndicator color="#FFFFFF" size="small" />
                <Text style={styles.submitButtonText}>Saving...</Text>
              </View>
            ) : (
              <View style={styles.submitButtonContent}>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.submitButtonText}>{isFirstTime ? 'Complete Profile' : 'Save Changes'}</Text>
              </View>
            )}
          </Pressable>

          {/* Terms & Privacy */}
          <View style={styles.termsContainer}>
            <Text style={styles.terms}>
              By completing your profile, you agree to our{' '}
              <Text style={styles.termsLink} onPress={() => navigation.navigate('TermsAndConditions' as any)}>Terms of Service</Text> and{' '}
              <Text style={styles.termsLink} onPress={() => navigation.navigate('PrivacyPolicy' as any)}>Privacy Policy</Text>
            </Text>
          </View>

          {!isFirstTime && (
            <TouchableOpacity 
              style={styles.deleteAccountContainer}
              onPress={() => Linking.openURL('mailto:tech.cockroach@gmail.com?subject=Account%20Deletion%20Request')}
            >
              <Text style={styles.deleteAccountText}>Request Account Deletion</Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAwareScrollView>

      <SearchableSelectModal
        visible={showPronounPicker}
        onClose={() => setShowPronounPicker(false)}
        options={pronounOptions}
        value={pronoun}
        onSelect={(val) => setPronoun(val)}
        title="Select Pronouns"
        placeholder="Search pronouns..."
      />

      <SearchableSelectModal
        visible={showStatePicker}
        onClose={() => setShowStatePicker(false)}
        options={stateOptions}
        value={state}
        onSelect={(val) => {
          setState(val);
          setDistrict(''); // Reset district when state changes
        }}
        title="Select State"
        placeholder="Search state..."
      />

      <SearchableSelectModal
        visible={showDistrictPicker}
        onClose={() => setShowDistrictPicker(false)}
        options={districtOptions}
        value={district}
        onSelect={(val) => setDistrict(val)}
        title="Select District"
        placeholder="Search district..."
      />

      <Modal
        visible={showPasswordModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowPasswordModal(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Password Guidelines</Text>
                  <TouchableOpacity onPress={() => setShowPasswordModal(false)} style={styles.closeButton}>
                    <Ionicons name="close" size={24} color={theme.colors.text} />
                  </TouchableOpacity>
                </View>
                <View style={styles.modalBody}>
                  <Text style={styles.modalText}>Your password must meet the following security requirements:</Text>
                  <View style={styles.ruleRow}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={theme.colors.primary} />
                    <Text style={styles.ruleText}>Minimum of 6 characters</Text>
                  </View>
                  <View style={styles.ruleRow}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={theme.colors.primary} />
                    <Text style={styles.ruleText}>At least 1 uppercase letter</Text>
                  </View>
                  <View style={styles.ruleRow}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={theme.colors.primary} />
                    <Text style={styles.ruleText}>At least 2 numeric digits</Text>
                  </View>
                  <View style={styles.ruleRow}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={theme.colors.primary} />
                    <Text style={styles.ruleText}>At least 1 special character (@, #, $, %)</Text>
                  </View>
                </View>
                <TouchableOpacity style={styles.modalPrimaryButton} onPress={() => setShowPasswordModal(false)}>
                  <Text style={styles.modalPrimaryButtonText}>Understood</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Country Picker Modal */}
      <Modal visible={showCountryPicker} animationType="slide" transparent={true} onRequestClose={() => setShowCountryPicker(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }}>
            <View style={{ backgroundColor: theme.colors.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, height: '60%', padding: 20 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 }}>
                <Text style={{ fontSize: 18, fontWeight: '600', color: theme.colors.text }}>Select Country Code</Text>
                <TouchableOpacity onPress={() => setShowCountryPicker(false)}>
                  <Ionicons name="close-circle" size={28} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <TextInput
                style={{ backgroundColor: theme.colors.background, padding: 12, borderRadius: 10, fontSize: 16, color: theme.colors.text, marginBottom: 15, borderWidth: 1, borderColor: theme.colors.border }}
                placeholder="Search country name or code..."
                placeholderTextColor={theme.colors.textSecondary}
                value={countrySearch}
                onChangeText={setCountrySearch}
                autoFocus={true}
                clearButtonMode="always"
              />
              <FlatList
                data={filteredCountries}
                keyExtractor={item => item.code}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={{ paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: theme.colors.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
                    onPress={() => {
                      setCountryCode(item.dial_code);
                      setShowCountryPicker(false);
                      setCountrySearch('');
                    }}
                  >
                    <Text style={{ fontSize: 16, color: theme.colors.text }}>{item.name} {item.code !== 'OT' ? `(${item.code})` : ''}</Text>
                    <Text style={{ fontSize: 16, color: theme.colors.primary, fontWeight: '600' }}>{item.dial_code}</Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

    </View>
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  topHeader: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.primary,
  },
  headerTitle: { ...theme.typography.heading2, fontSize: 22, color: '#fff', textAlign: 'center', flex: 1 },
  backButton: { padding: theme.spacing.xs, width: 40, alignItems: 'flex-start' },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 16,
  },
  skipText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    padding: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl + 20,
  },
  headerTextContainer: {
    marginBottom: theme.spacing.xl,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
  },
  subtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
  },
  avatarWrap: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: '35%',
    backgroundColor: theme.colors.primary,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: theme.colors.background,
  },
  form: {
    gap: theme.spacing.md,
  },
  /* Submit Button - custom styled, not using Button component */
  submitButton: {
    backgroundColor: theme.colors.primary,
    height: 54,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: theme.spacing.lg,
    shadowColor: theme.colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  pickerField: { marginBottom: theme.spacing.xs },
  pickerLabel: { color: theme.colors.textSecondary, fontSize: 13, marginBottom: 6, marginLeft: 2, fontWeight: '500' },
  pickerInput: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md, paddingHorizontal: theme.spacing.md, height: 48,
  },
  pickerInputError: {
    borderColor: theme.colors.error,
  },
  inlineError: {
    color: theme.colors.error,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  pickerValue: { flex: 1, color: theme.colors.text, fontSize: 16 },
  datePickerContainer: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
  },
  passwordContainer: {
    marginTop: theme.spacing.sm,
  },
  passwordGuidelines: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    marginTop: 4, paddingHorizontal: 4,
  },
  guidelineLink: {
    color: theme.colors.primary, fontSize: 13, fontWeight: '600', textDecorationLine: 'underline',
  },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: theme.spacing.xl,
  },
  modalContent: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg, width: '100%', maxWidth: 400, padding: theme.spacing.xl, ...theme.shadows.cardLarge,
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.lg,
  },
  modalTitle: {
    fontSize: 18, fontWeight: 'bold', color: theme.colors.text,
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    marginBottom: theme.spacing.xl,
  },
  modalText: {
    fontSize: 14, color: theme.colors.textSecondary, marginBottom: theme.spacing.md, lineHeight: 20,
  },
  ruleRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.sm, gap: 8,
  },
  ruleText: {
    fontSize: 14, color: theme.colors.text,
  },
  modalPrimaryButton: {
    backgroundColor: theme.colors.primary, paddingVertical: 14, borderRadius: theme.borderRadius.md, alignItems: 'center',
  },
  modalPrimaryButtonText: {
    color: '#FFFFFF', fontSize: 16, fontWeight: '600',
  },
  termsContainer: {
    marginTop: theme.spacing.lg,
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
  deleteAccountContainer: {
    marginTop: theme.spacing.xl,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  deleteAccountText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textDecorationLine: 'underline',
  },
}));

export default CompleteProfileScreen;
