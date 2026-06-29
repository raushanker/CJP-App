import os

COMPLETE_PROFILE_PATH = 'src/features/auth/screens/CompleteProfileScreen.tsx'

content = """import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Platform, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { makeStyles, useAppTheme } from '../../../core/theme';
import { Input, Button, Header, Avatar, SearchableSelectModal } from '../../../shared/components';
import { useAuthStore } from '../../../store/useAuthStore';
import { INDIA_STATES_DISTRICTS } from '../../../shared/data/indiaStates';

const CompleteProfileScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  
  const { user, completeProfile } = useAuthStore();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [mobileNumber, setMobileNumber] = useState(user?.mobileNumber || '');
  const [state, setState] = useState(user?.state || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [otherDistrict, setOtherDistrict] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState(user?.dateOfBirth || '');
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || '');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showStatePicker, setShowStatePicker] = useState(false);
  const [showDistrictPicker, setShowDistrictPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const stateOptions = Object.keys(INDIA_STATES_DISTRICTS).sort();
  const districtOptions = state ? INDIA_STATES_DISTRICTS[state] || ['Other'] : [];

  const handleNameChange = (text: string) => {
    const cleaned = text.replace(/[^a-zA-Z\s]/g, '');
    const capitalized = cleaned.replace(/\\b\w/g, c => c.toUpperCase());
    setFullName(capitalized);
  };

  const handleMobileChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 10);
    setMobileNumber(cleaned);
  };

  const formatDOB = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '');
    let formatted = cleaned;
    if (cleaned.length > 4) {
      formatted = cleaned.slice(0, 4) + '/' + cleaned.slice(4);
    }
    if (cleaned.length > 6) {
      formatted = formatted.slice(0, 7) + '/' + cleaned.slice(6, 8);
    }
    setDateOfBirth(formatted);
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const yyyy = selectedDate.getFullYear();
      const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const dd = String(selectedDate.getDate()).padStart(2, '0');
      setDateOfBirth(`${yyyy}/${mm}/${dd}`);
    }
  };

  const handlePickImage = async () => {
    const permResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permResult.granted) {
      Alert.alert('Permission Denied', 'We need camera roll permissions to update your profile picture.');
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
    }
  };

  const handleSubmit = useCallback(() => {
    if (!fullName.trim() || !mobileNumber.trim()) {
      return;
    }
    if (mobileNumber.length !== 10) {
      alert('Please enter a valid 10-digit mobile number.');
      return;
    }
    const dobRegex = /^\d{4}\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])$/;
    if (dateOfBirth && !dobRegex.test(dateOfBirth)) {
      alert('Date of birth must be YYYY/MM/DD.');
      return;
    }

    setIsSubmitting(true);

    const now = new Date().toISOString();
    setTimeout(() => {
      completeProfile({
        fullName,
        mobileNumber,
        state,
        district: district === 'Other' ? otherDistrict : district,
        dateOfBirth,
        profilePhoto,
        isProfileComplete: true,
        updatedAt: now,
      });
      setIsSubmitting(false);
    }, 1500);
  }, [fullName, mobileNumber, state, district, otherDistrict, dateOfBirth, profilePhoto, completeProfile]);

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Complete Profile" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>Welcome to CJP!</Text>
          <Text style={styles.subtitle}>Let's complete your profile to get started.</Text>
        </View>

        <TouchableOpacity style={styles.avatarWrap} onPress={handlePickImage}>
          <Avatar uri={profilePhoto} fallback={fullName.slice(0, 2).toUpperCase() || 'U'} size="xl" />
          <View style={styles.cameraIcon}>
            <Ionicons name="camera" size={16} color="#fff" />
          </View>
        </TouchableOpacity>

        <View style={styles.form}>
          <Input
            label="Full Name *"
            value={fullName}
            onChangeText={handleNameChange}
            placeholder="Enter your full name"
            icon="person-outline"
          />

          <Input
            label="Mobile Number *"
            value={mobileNumber}
            onChangeText={handleMobileChange}
            placeholder="10-digit mobile number"
            keyboardType="phone-pad"
            icon="call-outline"
          />

          <View style={styles.pickerField}>
            <Text style={styles.pickerLabel}>State</Text>
            <TouchableOpacity
              style={styles.pickerInput}
              onPress={() => setShowStatePicker(true)}
            >
              <Ionicons name="map-outline" size={18} color={theme.colors.textSecondary} style={{ marginRight: theme.spacing.sm }} />
              <Text style={[styles.pickerValue, !state && { color: theme.colors.textSecondary }]}>
                {state || 'Select state'}
              </Text>
              <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.pickerField}>
            <Text style={styles.pickerLabel}>District</Text>
            <TouchableOpacity
              style={styles.pickerInput}
              onPress={() => {
                if (!state) {
                  Alert.alert('Select State', 'Please select a state first.');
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
          </View>

          {district === 'Other' && (
            <Input 
              label="Type District Name" 
              value={otherDistrict} 
              onChangeText={(text) => {
                const cleaned = text.replace(/[^a-zA-Z\s]/g, '');
                const capitalized = cleaned.replace(/\\b\w/g, c => c.toUpperCase());
                setOtherDistrict(capitalized);
              }} 
              placeholder="Your custom district" 
              icon="create-outline" 
            />
          )}

          <View style={styles.datePickerContainer}>
            <View style={{ flex: 1 }}>
              <Input
                label="Date of Birth"
                value={dateOfBirth}
                onChangeText={formatDOB}
                placeholder="YYYY/MM/DD"
                keyboardType="numeric"
                icon="calendar-outline"
              />
            </View>
            <TouchableOpacity 
              style={styles.calendarBtn} 
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={dateOfBirth && dateOfBirth.length === 10 ? new Date(dateOfBirth) : new Date()}
              mode="date"
              display="default"
              onChange={handleDateChange}
              maximumDate={new Date()}
            />
          )}

          <Button
            title="Complete Profile"
            onPress={handleSubmit}
            variant="primary"
            loading={isSubmitting}
            disabled={!fullName.trim() || !mobileNumber.trim() || isSubmitting}
            style={styles.submitButton}
          />
        </View>
      </ScrollView>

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
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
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
  submitButton: {
    marginTop: theme.spacing.lg,
  },
  pickerField: { marginBottom: theme.spacing.xs },
  pickerLabel: { color: theme.colors.textSecondary, fontSize: 13, marginBottom: 6, marginLeft: 2, fontWeight: '500' },
  pickerInput: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md, paddingHorizontal: theme.spacing.md, height: 48,
  },
  pickerValue: { flex: 1, color: theme.colors.text, fontSize: 16 },
  datePickerContainer: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md,
  },
  calendarBtn: {
    height: 48, width: 48, marginTop: 18,
    backgroundColor: theme.colors.primary + '15', borderRadius: theme.borderRadius.md,
    alignItems: 'center', justifyContent: 'center',
  },
}));

export default CompleteProfileScreen;
"""

with open(COMPLETE_PROFILE_PATH, 'w') as f:
    f.write(content)

