import React, { useState } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Image,
  Modal,
  Switch,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { collection, addDoc, serverTimestamp, doc, getDoc, updateDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AdEventType, InterstitialAd } from 'react-native-google-mobile-ads';
import { preloadInterstitialAd, resetInterstitialAd } from '../../../core/admob';

import { makeStyles, useAppTheme } from '../../../core/theme';
import { Header, Input, Button, CustomDatePicker, TimePicker, SwitchTypeModal } from '../../../shared/components';
import { SearchableSelectModal } from '../../../shared/components/SearchableSelectModal';
import { db } from '../../../core/firebase';
import { uploadImage } from '../../../core/cloudinary';
import { useAuthStore } from '../../../store/useAuthStore';
import { useTranslation } from '../../../core/i18n';
import { showToast } from '../../../shared/components/Toast';

const EVENT_TYPES = ['Offline', 'Online', 'Hybrid'];

const CreateEventScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user, isAuthenticated } = useAuthStore();
  const { t } = useTranslation();
  const editEventId = route.params?.editEventId;

  // Form State
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('Offline');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('2026-01-01');
  const [time, setTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('');
  const [googleMapsLink, setGoogleMapsLink] = useState('');
  const [registrationRequired, setRegistrationRequired] = useState(false);
  const [maxParticipants, setMaxParticipants] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [website, setWebsite] = useState('');

  // Image State
  const [images, setImages] = useState<{ uri: string; public_id?: string }[]>([]);
  
  // UI State
  const [isLoading, setIsLoading] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showSwitchMenu, setShowSwitchMenu] = useState(false);
  const [showAdditionalDetails, setShowAdditionalDetails] = useState(false);
  const [forceClose, setForceClose] = useState(false);

  const [interstitialAd, setInterstitialAd] = useState<InterstitialAd | null>(null);
  const [adLoaded, setAdLoaded] = useState(false);

  React.useEffect(() => {
    // Preload ad on mount
    const ad = preloadInterstitialAd();
    setInterstitialAd(ad);

    const unsubscribeLoaded = ad.addAdEventListener(AdEventType.LOADED, () => {
      setAdLoaded(true);
    });

    return () => {
      unsubscribeLoaded();
    };
  }, []);

  // Stores original values when editing — used to detect unsaved changes
  const originalValuesRef = React.useRef<Record<string, any> | null>(null);

  React.useEffect(() => {
    if (editEventId) {
      setIsLoading(true);
      getDoc(doc(db, 'events', editEventId)).then(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setTitle(data.title || '');
          setEventType(data.eventType || 'Offline');
          setDescription(data.description || '');
          setDate(data.date || '');
          setTime(data.time || '');
          setEndTime(data.endTime || '');
          setVenue(data.venue || '');
          setCity(data.city || '');
          setGoogleMapsLink(data.googleMapsLink || '');
          setRegistrationRequired(data.registrationRequired || false);
          setMaxParticipants((data.maxParticipants || '').toString());
          setOrganizerName(data.organizerName || '');
          setContactNumber(data.contactNumber || '');
          setWebsite(data.website || '');

          // Map existing Cloudinary images
          const existingImages = (data.images || []).map((url: string, index: number) => ({
            uri: url,
            public_id: data.cloudinaryPublicIds?.[index] || undefined,
          }));
          setImages(existingImages);

          // Snapshot original values AFTER all setX calls
          originalValuesRef.current = {
            title: data.title || '',
            description: data.description || '',
            venue: data.venue || '',
            city: data.city || '',
            date: data.date || '',
            time: data.time || '',
            endTime: data.endTime || '',
            organizerName: data.organizerName || '',
            contactNumber: data.contactNumber || '',
            website: data.website || '',
            googleMapsLink: data.googleMapsLink || '',
            imagesCount: existingImages.length,
          };
        }
        setIsLoading(false);
      });
    } else {
      // Load draft if available
      AsyncStorage.getItem('draft_event').then(draft => {
        if (draft) {
          try {
            const data = JSON.parse(draft);
            setTitle(data.title || '');
            setDescription(data.description || '');
            if (data.eventType) setEventType(data.eventType);
            setVenue(data.venue || '');
            setCity(data.city || '');
            setDate(data.date || '');
            setTime(data.time || '');
            setEndTime(data.endTime || '');
            setOrganizerName(data.organizerName || '');
            setContactNumber(data.contactNumber || '');
            setWebsite(data.website || '');
            setGoogleMapsLink(data.googleMapsLink || '');
            if (data.images) setImages(data.images);
          } catch (e) {
            console.error('Failed to parse draft', e);
          }
        }
      });
    }
  }, [editEventId]);

  // Unsaved changes guard — intercepts back button, swipe, and header back
  React.useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (isLoading || forceClose) return;

      let isDirty: boolean;
      if (editEventId) {
        if (!originalValuesRef.current) return;
        const orig = originalValuesRef.current;
        isDirty =
          title !== orig.title ||
          description !== orig.description ||
          venue !== orig.venue ||
          city !== orig.city ||
          date !== orig.date ||
          time !== orig.time ||
          endTime !== orig.endTime ||
          organizerName !== orig.organizerName ||
          contactNumber !== orig.contactNumber ||
          website !== orig.website ||
          googleMapsLink !== orig.googleMapsLink ||
          images.length !== orig.imagesCount;
      } else {
        isDirty =
          title.trim().length > 0 ||
          description.trim().length > 0 ||
          venue.trim().length > 0 ||
          images.length > 0;
      }
      if (!isDirty) return;

      e.preventDefault();

      if (Platform.OS === 'web') {
        const discard = window.confirm('You have unsaved changes. Discard?');
        if (discard) {
          if (!editEventId) AsyncStorage.removeItem('draft_event');
          setForceClose(true);
          setTimeout(() => navigation.dispatch(e.data.action), 0);
        }
        return;
      }

      const buttons: any[] = [
        { text: t('Keep Editing'), style: 'cancel' }
      ];

      if (!editEventId) {
        buttons.push({
          text: t('Save as Draft'),
          onPress: async () => {
            const draft = { title, description, eventType, venue, city, date, time, endTime, organizerName, contactNumber, website, googleMapsLink, images };
            await AsyncStorage.setItem('draft_event', JSON.stringify(draft));
            setForceClose(true);
            setTimeout(() => navigation.dispatch(e.data.action), 0);
          }
        });
      }

      buttons.push({
        text: t('Discard'),
        style: 'destructive',
        onPress: async () => {
          if (!editEventId) await AsyncStorage.removeItem('draft_event');
          setForceClose(true);
          setTimeout(() => navigation.dispatch(e.data.action), 0);
        },
      });

      Alert.alert(
        t('Discard changes?'),
        t('You have unsaved changes. What would you like to do?'),
        buttons,
      );
    });
    return unsubscribe;
  }, [navigation, isLoading, forceClose, editEventId, title, description, venue, city, date, time, endTime, organizerName, contactNumber, website, googleMapsLink, images]);

  const handleSwitchType = (targetType: 'Post' | 'Campaign' | 'Event') => {
    setShowSwitchMenu(false);
    if (targetType === 'Event') return;

    const targetScreen = targetType === 'Post' ? 'Create' : 'CreateCampaign';

    let isDirty = false;
    const orig = originalValuesRef.current;

    if (editEventId && orig) {
      isDirty =
        title !== orig.title ||
        description !== orig.description ||
        venue !== orig.venue ||
        city !== orig.city ||
        date !== orig.date ||
        time !== orig.time ||
        endTime !== orig.endTime ||
        organizerName !== orig.organizerName ||
        contactNumber !== orig.contactNumber ||
        website !== orig.website ||
        googleMapsLink !== orig.googleMapsLink ||
        images.length !== orig.imagesCount;
    } else {
      isDirty =
        title.trim().length > 0 ||
        description.trim().length > 0 ||
        venue.trim().length > 0 ||
        images.length > 0;
    }

    if (!isDirty) {
      setForceClose(true);
      setTimeout(() => {
        if (targetType === 'Post') {
          navigation.navigate('Main', { screen: 'Create' });
        } else {
          navigation.replace(targetScreen);
        }
      }, 0);
      return;
    }

    if (Platform.OS === 'web') {
      if (window.confirm('You have unsaved content. Discard and switch?')) {
        if (!editEventId) AsyncStorage.removeItem('draft_event');
        setForceClose(true);
        setTimeout(() => {
          if (targetType === 'Post') navigation.navigate('Main', { screen: 'Create' });
          else navigation.replace(targetScreen);
        }, 0);
      }
      return;
    }

    Alert.alert(
      t('Discard changes?'),
      t('You have unsaved content. Switch anyway?'),
      [
        { text: t('Cancel'), style: 'cancel' },
        {
          text: t('Discard & Switch'),
          style: 'destructive',
          onPress: async () => {
            if (!editEventId) await AsyncStorage.removeItem('draft_event');
            setForceClose(true);
            setTimeout(() => {
              if (targetType === 'Post') navigation.navigate('Main', { screen: 'Create' });
              else navigation.replace(targetScreen);
            }, 0);
          },
        },
      ]
    );
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 3 - images.length,
      quality: 0.75,
    });
    if (!result.canceled && result.assets) {
      const oversized = result.assets.filter(a => a.fileSize && a.fileSize > 10 * 1024 * 1024);
      if (oversized.length > 0) {
        Alert.alert(
          t('Image Too Large'),
          t('Please upload images smaller than 10 MB. Large images have been skipped.'),
          [{ text: t('OK') }]
        );
      }
      const validAssets = result.assets.filter(a => !a.fileSize || a.fileSize <= 10 * 1024 * 1024);
      const newImages = validAssets.map(a => ({ uri: a.uri }));
      setImages(prev => [...prev, ...newImages].slice(0, 3));
    }
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    if (!isAuthenticated || !user) {
      Alert.alert(t('Login Required'), t('You must be logged in to create an event.'));
      return;
    }
    
    // Validations
    if (!title.trim() || !eventType || !date.trim() || !time.trim() || !venue.trim()) {
      Alert.alert(t('Missing Fields'), t('Title, Event Type, Date, Time, and Venue are required.'));
      return;
    }

    setIsLoading(true);
    try {
      let finalSecureUrls: string[] = [];
      let finalPublicIds: string[] = [];

      for (const img of images) {
        // Upload any local URI — file://, content://, data:, blob: (but NOT already uploaded https://)
        const isLocalUri = !img.uri.startsWith('https://');
        if (isLocalUri) {
          try {
            const { secure_url, public_id } = await uploadImage(img.uri, 'event_banners');
            if (!secure_url || !secure_url.startsWith('https://')) {
              throw new Error('Invalid URL returned from Cloudinary');
            }
            finalSecureUrls.push(secure_url);
            finalPublicIds.push(public_id);
          } catch (uploadError: any) {
            console.error('Failed to upload image:', uploadError);
            setIsLoading(false);
            showToast(`Image upload failed: ${uploadError.message}`, 'error');
            return;
          }
        } else {
          // Already a Cloudinary URL (editing existing event)
          finalSecureUrls.push(img.uri);
          if (img.public_id) finalPublicIds.push(img.public_id);
        }
      }

      const eventData = {
        title: title.trim(),
        eventType,
        description: description.trim(),
        date: date.trim(),
        time: time.trim(),
        endTime: endTime.trim(),
        venue: venue.trim(),
        city: city.trim(),
        googleMapsLink: googleMapsLink.trim(),
        registrationRequired,
        maxParticipants: maxParticipants ? parseInt(maxParticipants, 10) : null,
        organizerName: organizerName.trim(),
        contactNumber: contactNumber.trim(),
        website: website.trim(),
        images: finalSecureUrls,
        cloudinaryPublicIds: finalPublicIds,
        coverImage: finalSecureUrls[0] || null, // UI fallback handles the rest
        updatedAt: serverTimestamp(),
      };

      if (editEventId) {
        await updateDoc(doc(db, 'events', editEventId), eventData);
        showToast(t('Event updated successfully!'), 'success');
        navigation.goBack();
      } else {
        const newEventRef = await addDoc(collection(db, 'events'), {
          ...eventData,
          authorId: user.id,
          authorName: user.fullName || 'Anonymous',
          createdBy: user.id,
          status: 'active',
          attendeesCount: 0,
          likes: [],
          comments: [],
          shares: 0,
          reportCount: 0,
          participants: [],
          savedBy: [],
          createdAt: serverTimestamp(),
          isActive: true,
        });
        await AsyncStorage.removeItem('draft_event');
        showToast(t('Event created successfully! 🎉'), 'success');
        
        const navigateToEvent = () => {
          navigation.reset({
            index: 1,
            routes: [
              { name: 'Main', params: { screen: 'Events', params: { refreshFeed: Date.now() } } },
              { name: 'EventDetail', params: { eventId: newEventRef.id } }
            ],
          });
        };

        if (adLoaded && interstitialAd) {
          interstitialAd.addAdEventListener(AdEventType.CLOSED, () => {
            resetInterstitialAd();
            navigateToEvent();
          });
          interstitialAd.addAdEventListener(AdEventType.ERROR, () => {
            navigateToEvent();
          });
          interstitialAd.show();
        } else {
          navigateToEvent();
        }
      }
    } catch (error: any) {
      Alert.alert(t('Error'), error.message || t('Could not save event.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header 
        title={editEventId ? t('Edit Event') : t('Create Event')}
        onTitlePress={!editEventId ? () => setShowSwitchMenu(true) : undefined}
        titleIcon={!editEventId ? 'chevron-down' : undefined}
        showBack
        onBack={() => {
          if (!isLoading && !forceClose) {
            navigation.goBack();
          }
        }}
        rightAction={() => setShowHelp(true)}
        rightIcon="help-circle-outline"
      />

      {!editEventId && (
        <SwitchTypeModal 
          visible={showSwitchMenu} 
          onClose={() => setShowSwitchMenu(false)} 
          currentType="Event"
          onSelect={handleSwitchType}
        />
      )}
      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: 150 }]}
        keyboardShouldPersistTaps="handled"
        enableOnAndroid={true}
        extraScrollHeight={80}
      >
          


          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('Core Details')}</Text>
          </View>

          <Input
            label={t("Event Title *")}
            value={title}
            onChangeText={setTitle}
            autoCapitalize="sentences"
            placeholder={t("Name of your event")}
            icon="calendar-outline"
            maxLength={100}
          />

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>{t("Event Type *")}</Text>
            <TouchableOpacity style={styles.pickerButton} onPress={() => setShowTypePicker(true)}>
              <Text style={[styles.pickerButtonText, !eventType && { color: theme.colors.textSecondary }]}>
                {eventType || t("Select event type")}
              </Text>
              <Ionicons name="chevron-down" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.row}>
            <View style={styles.flexHalf}>
              <CustomDatePicker
                label={t("Date *")}
                value={date}
                onChangeText={setDate}
              />
            </View>
            <View style={styles.flexHalf}>
              <TimePicker
                label={t("Start Time *")}
                value={time}
                onChangeText={setTime}
              />
            </View>
          </View>

          <Input
            label={t("Venue / Link *")}
            value={venue}
            onChangeText={setVenue}
            placeholder={eventType === 'Online' ? t("Meeting Link (Zoom, Meet)") : t("Location address")}
            icon="location-outline"
            multiline
            autoCapitalize="sentences"
            maxLength={300}
          />

          <Input
            label={t("Description")}
            value={description}
            onChangeText={setDescription}
            autoCapitalize="sentences"
            placeholder={t("What is this event about?")}
            multiline
            style={{ minHeight: 120 }}
            maxLength={2000}
          />

          {/* Image Upload Hero Section */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('Images')}</Text>
          </View>
          <View style={styles.imageSection}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, paddingBottom: 10 }}>
              {images.map((img, idx) => (
                <View key={idx} style={[styles.bannerContainer, { marginRight: 10, width: 280, height: 158 }]}>
                  <Image source={{ uri: img.uri }} style={[styles.bannerImage, { borderRadius: 12 }]} />
                  <TouchableOpacity style={styles.removeImageBtn} onPress={() => removeImage(idx)}>
                    <Ionicons name="close" size={20} color="#fff" />
                  </TouchableOpacity>
                  {idx === 0 && (
                    <View style={styles.coverBadge}>
                      <Text style={styles.coverBadgeText}>{t('Cover')}</Text>
                    </View>
                  )}
                </View>
              ))}
              {images.length < 3 && (
                <TouchableOpacity style={[styles.addImageBtn, { width: 280, height: 158, borderRadius: 12 }]} onPress={pickImage}>
                  <Ionicons name="image-outline" size={32} color={theme.colors.primary} />
                  <Text style={styles.addImageText}>{t("Add Images")} ({images.length}/3)</Text>
                  <Text style={styles.addImageSubtext}>{t("16:9 Recommended")}</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>

          <TouchableOpacity 
            style={styles.collapsibleHeader} 
            onPress={() => setShowAdditionalDetails(!showAdditionalDetails)}
            activeOpacity={0.7}
          >
            <Text style={styles.sectionTitle}>{t('Additional Details')}</Text>
            <Ionicons name={showAdditionalDetails ? "chevron-up" : "chevron-down"} size={24} color={theme.colors.primary} />
          </TouchableOpacity>

          {showAdditionalDetails && (
            <View style={styles.additionalDetailsContainer}>
              <TimePicker
                label={t("End Time")}
                value={endTime}
                onChangeText={setEndTime}
              />

              {eventType !== 'Online' && (
                <>
                  <Input
                    label={t("City")}
                    value={city}
                    onChangeText={setCity}
                    placeholder={t("City")}
                    icon="business-outline"
                    autoCapitalize="words"
                    maxLength={100}
                  />
                  <Input
                    label={t("Google Maps Link")}
                    value={googleMapsLink}
                    onChangeText={setGoogleMapsLink}
                    placeholder={t("https://maps.google.com/...")}
                    icon="map-outline"
                    keyboardType="url"
                    autoCapitalize="none"
                    maxLength={300}
                  />
                </>
              )}

              <View style={styles.switchContainer}>
                <Text style={styles.switchLabel}>{t("Registration Required")}</Text>
                <Switch
                  value={registrationRequired}
                  onValueChange={setRegistrationRequired}
                  trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <Input
                label={t("Max Participants")}
                value={maxParticipants}
                onChangeText={setMaxParticipants}
                placeholder={t("Leave empty for unlimited")}
                icon="people-outline"
                keyboardType="numeric"
                maxLength={10}
              />

              <Input
                label={t("Organizer Name")}
                value={organizerName}
                onChangeText={setOrganizerName}
                placeholder={t("Name of the host or organization")}
                icon="person-outline"
                autoCapitalize="words"
                maxLength={100}
              />

              <Input
                label={t("Contact Number")}
                value={contactNumber}
                onChangeText={(val) => setContactNumber(val.replace(/[^0-9]/g, ''))}
                placeholder={t("9876543210")}
                icon="call-outline"
                keyboardType="phone-pad"
                maxLength={10}
              />

              <Input
                label={t("Website")}
                value={website}
                onChangeText={setWebsite}
                placeholder={t("https://...")}
                icon="globe-outline"
                keyboardType="url"
                autoCapitalize="none"
                maxLength={300}
              />
            </View>
          )}

        </KeyboardAwareScrollView>

        <View style={styles.footer}>
          <Button
            title={isLoading ? (editEventId ? t('Updating...') : t('Creating...')) : (editEventId ? t('Update Event') : t('Create Event'))}
            onPress={handleCreate}
            variant="primary"
            loading={isLoading}
            size="lg"
          />
        </View>

      <SearchableSelectModal
        visible={showTypePicker}
        onClose={() => setShowTypePicker(false)}
        options={EVENT_TYPES}
        value={eventType}
        onSelect={setEventType}
        title={t("Select Event Type")}
      />

      <Modal visible={showHelp} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowHelp(false)}>
        <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: Math.max(insets.top, 10), paddingBottom: theme.spacing.md, paddingHorizontal: theme.spacing.md, backgroundColor: theme.colors.primary }}>
            <TouchableOpacity onPress={() => setShowHelp(false)} style={{ padding: theme.spacing.xs, marginRight: theme.spacing.sm }}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={{ ...theme.typography.heading3, color: '#FFFFFF', flex: 1 }}>{t("Event Guidelines")}</Text>
          </View>
          <ScrollView contentContainerStyle={{ padding: theme.spacing.md, paddingBottom: 120 }}>
            <Text style={{ ...theme.typography.heading3, color: theme.colors.primary, marginBottom: theme.spacing.xs }}>{t("Creating an Event")}</Text>
            <Text style={{ color: theme.colors.text, lineHeight: 22, marginBottom: theme.spacing.md }}>
              • {t("Choose whether your event is offline, online, or hybrid.")}{'\n'}
              • {t("Ensure your date and time are clear.")}{'\n'}
              • {t("Add a registration limit if you have space constraints.")}{'\n'}
              • {t("Contact info helps participants reach out with questions.")}
            </Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xxl, gap: theme.spacing.md },
  footer: { 
    padding: theme.spacing.md, 
    backgroundColor: theme.colors.surface, 
    borderTopWidth: 1, 
    borderTopColor: theme.colors.border 
  },
  infoCard: {
    backgroundColor: theme.colors.primary + '15', borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.primary + '33', padding: theme.spacing.md,
  },
  infoText: { color: theme.colors.text, fontSize: 13, lineHeight: 20 },
  imageSection: { marginBottom: theme.spacing.sm, marginTop: theme.spacing.sm },
  bannerContainer: { width: '100%', height: 160, borderRadius: theme.borderRadius.md, overflow: 'hidden', position: 'relative' },
  bannerImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  removeImageBtn: { 
    position: 'absolute', top: 8, right: 8, 
    backgroundColor: 'rgba(0,0,0,0.6)', 
    borderRadius: 16, width: 32, height: 32, 
    alignItems: 'center', justifyContent: 'center' 
  },
  coverBadge: {
    position: 'absolute', bottom: 8, left: 8,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4,
  },
  coverBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' },
  addImageBtn: {
    width: '100%', height: 120, backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: theme.colors.border,
    borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center',
  },
  addImageText: { color: theme.colors.primary, fontSize: 14, marginTop: 8, fontWeight: '600' },
  addImageSubtext: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 },
  sectionHeader: { marginTop: theme.spacing.md, marginBottom: theme.spacing.xs },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: theme.colors.text },
  row: { flexDirection: 'row', gap: theme.spacing.md },
  flexHalf: { flex: 1 },
  inputContainer: { marginBottom: theme.spacing.md },
  collapsibleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  additionalDetailsContainer: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.md,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 6,
    marginLeft: 4,
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    paddingHorizontal: theme.spacing.md,
    height: 48,
  },
  pickerButtonText: {
    fontSize: 15,
    color: theme.colors.text,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: theme.colors.text,
  },
}));

export default CreateEventScreen;
