import os

EDIT_PROFILE_PATH = 'src/features/profile/screens/EditProfileScreen.tsx'

content = """import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Input, Button, Header, Avatar, SearchableSelectModal } from '../../../shared/components';
import { useAuthStore } from '../../../store/useAuthStore';
import { INDIA_STATES_DISTRICTS } from '../../../shared/data/indiaStates';

const EditProfileScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();
  const user = useAuthStore(s => s.user);
  
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [mobile, setMobile] = useState(user?.mobileNumber || '');
  const [state, setState] = useState(user?.state || '');
  const [district, setDistrict] = useState(user?.district || '');
  const [otherDistrict, setOtherDistrict] = useState('');
  const [dob, setDob] = useState(user?.dateOfBirth || '');
  const [photoUri, setPhotoUri] = useState(user?.profilePhoto || '');
  
  const [isSaving, setIsSaving] = useState(false);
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

  const handleDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(false);
    if (selectedDate) {
      const yyyy = selectedDate.getFullYear();
      const mm = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const dd = String(selectedDate.getDate()).padStart(2, '0');
      setDob(`${yyyy}/${mm}/${dd}`);
    }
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
    setDob(formatted);
  };

  const handleMobileChange = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, 10);
    setMobile(cleaned);
  };

  const pickPhoto = async () => {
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
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleSave = () => {
    if (!fullName.trim()) {
      Alert.alert('Required', 'Full name cannot be empty.');
      return;
    }
    if (mobile.length !== 10) {
      Alert.alert('Invalid', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    
    const dobRegex = /^\d{4}\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])$/;
    if (dob && !dobRegex.test(dob)) {
      Alert.alert('Invalid Format', 'Date of birth must be YYYY/MM/DD.');
      return;
    }

    setIsSaving(true);
    // TODO: Connect to backend
    setTimeout(() => {
      setIsSaving(false);
      Alert.alert('Profile Updated', 'Your profile has been saved.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    }, 1500);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Header title="Edit Profile" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TouchableOpacity style={styles.avatarWrap} onPress={pickPhoto}>
          <Avatar uri={photoUri} fallback={fullName.slice(0, 2).toUpperCase() || 'U'} size="xl" />
          <View style={styles.cameraIcon}>
            <Ionicons name="camera" size={16} color="#fff" />
          </View>
          <Text style={styles.changePhotoText}>Tap to change photo</Text>
        </TouchableOpacity>

        <Input 
          label="Email Address" 
          value={user?.email || 'findgenz@gmail.com'} 
          onChangeText={() => {}} 
          placeholder="Email" 
          icon="mail-outline" 
          editable={false}
        />
        <Input 
          label="Full Name *" 
          value={fullName} 
          onChangeText={handleNameChange} 
          placeholder="Your full name" 
          icon="person-outline" 
        />
        <Input 
          label="Mobile Number *" 
          value={mobile} 
          onChangeText={handleMobileChange} 
          placeholder="10-digit mobile number" 
          icon="call-outline" 
          keyboardType="numeric"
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
              value={dob} 
              onChangeText={formatDOB} 
              placeholder="YYYY/MM/DD" 
              icon="calendar-outline" 
              keyboardType="numeric"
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
            value={dob && dob.length === 10 ? new Date(dob) : new Date()}
            mode="date"
            display="default"
            onChange={handleDateChange}
            maximumDate={new Date()}
          />
        )}

        <Button
          title={isSaving ? 'Saving...' : 'Save Changes'}
          onPress={handleSave}
          variant="primary"
          loading={isSaving}
          size="lg"
          style={{ marginTop: theme.spacing.md }}
        />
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
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xxl, gap: theme.spacing.sm },
  avatarWrap: { alignItems: 'center', marginBottom: theme.spacing.md },
  cameraIcon: {
    position: 'absolute', bottom: 0, right: '35%', backgroundColor: theme.colors.primary,
    width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: theme.colors.background,
  },
  changePhotoText: { marginTop: theme.spacing.sm, color: theme.colors.primary, fontSize: 14, fontWeight: '500' },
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

export default EditProfileScreen;
"""

with open(EDIT_PROFILE_PATH, 'w') as f:
    f.write(content)

