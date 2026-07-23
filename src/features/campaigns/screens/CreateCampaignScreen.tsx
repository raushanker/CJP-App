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
  KeyboardAvoidingView,
  Image,
  Modal,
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
import { Header, Input, Button, CustomDatePicker, SwitchTypeModal } from '../../../shared/components';
import { SearchableSelectModal } from '../../../shared/components/SearchableSelectModal';
import { db } from '../../../core/firebase';
import { uploadImage } from '../../../core/cloudinary';
import { useAuthStore } from '../../../store/useAuthStore';
import { useTranslation } from '../../../core/i18n';
import { showToast } from '../../../shared/components/Toast';

const CATEGORIES = [
  'Education',
  'Employment',
  'Environment',
  'Social Justice',
  'Women',
  'Youth',
  'Health',
  'Other',
];

const CreateCampaignScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user, isAuthenticated } = useAuthStore();
  const { t } = useTranslation();
  const editCampaignId = route.params?.editCampaignId;

  // Form State
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [target, setTarget] = useState('');
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [location, setLocation] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [externalLink, setExternalLink] = useState('');

  // Image State
  const [images, setImages] = useState<{ uri: string; public_id?: string }[]>([]);
  
  // UI State
  const [isLoading, setIsLoading] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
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
    if (editCampaignId) {
      setIsLoading(true);
      getDoc(doc(db, 'campaigns', editCampaignId)).then(docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setTitle(data.title || '');
          setShortDescription(data.shortDescription || '');
          setDescription(data.description || '');
          setCategory(data.category || CATEGORIES[0]);
          setTarget((data.targetCount || '').toString());
          setStartDate(data.startDate || '');
          setEndDate(data.endDate || '');
          setLocation(data.location || '');
          setContactNumber(data.contactNumber || '');
          setExternalLink(data.externalLink || '');

          // Map existing Cloudinary images
          const existingImages = (data.images || []).map((url: string, index: number) => ({
            uri: url,
            public_id: data.cloudinaryPublicIds?.[index] || undefined,
          }));
          setImages(existingImages);

          // Snapshot original values AFTER all setX calls
          originalValuesRef.current = {
            title: data.title || '',
            shortDescription: data.shortDescription || '',
            description: data.description || '',
            location: data.location || '',
            contactNumber: data.contactNumber || '',
            externalLink: data.externalLink || '',
            target: (data.targetCount || '').toString(),
            startDate: data.startDate || '',
            endDate: data.endDate || '',
            imagesCount: existingImages.length,
          };
        }
        setIsLoading(false);
      });
    } else {
      // Load draft if available
      AsyncStorage.getItem('draft_campaign').then(draft => {
        if (draft) {
          try {
            const data = JSON.parse(draft);
            setTitle(data.title || '');
            setShortDescription(data.shortDescription || '');
            setDescription(data.description || '');
            if (data.category) setCategory(data.category);
            setTarget(data.target || '');
            setStartDate(data.startDate || '');
            setEndDate(data.endDate || '');
            setLocation(data.location || '');
            setContactNumber(data.contactNumber || '');
            setExternalLink(data.externalLink || '');
            if (data.images) setImages(data.images);
          } catch (e) {
            console.error('Failed to parse draft', e);
          }
        }
      });
    }
  }, [editCampaignId]);

  // Unsaved changes guard — intercepts back button, swipe, and header back
  React.useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (isLoading || forceClose) return;

      let isDirty = false;
      if (editCampaignId) {
        if (!originalValuesRef.current) return; // Not loaded yet
        const orig = originalValuesRef.current;
        isDirty =
          title !== orig.title ||
          shortDescription !== orig.shortDescription ||
          description !== orig.description ||
          location !== orig.location ||
          contactNumber !== orig.contactNumber ||
          externalLink !== orig.externalLink ||
          target !== orig.target ||
          startDate !== orig.startDate ||
          endDate !== orig.endDate ||
          images.length !== orig.imagesCount;
      } else {
        isDirty =
          title.trim().length > 0 ||
          description.trim().length > 0 ||
          shortDescription.trim().length > 0 ||
          location.trim().length > 0 ||
          images.length > 0;
      }

      if (!isDirty) return;

      e.preventDefault();

      if (Platform.OS === 'web') {
        const discard = window.confirm('You have unsaved changes. Discard?');
        if (discard) {
          if (!editCampaignId) AsyncStorage.removeItem('draft_campaign');
          setForceClose(true);
          setTimeout(() => navigation.dispatch(e.data.action), 0);
        }
        return;
      }

      const buttons: any[] = [
        { text: t('Keep Editing'), style: 'cancel' }
      ];

      if (!editCampaignId) {
        buttons.push({
          text: t('Save as Draft'),
          onPress: async () => {
            const draft = { title, shortDescription, description, category, target, startDate, endDate, location, contactNumber, externalLink, images };
            await AsyncStorage.setItem('draft_campaign', JSON.stringify(draft));
            setForceClose(true);
            setTimeout(() => navigation.dispatch(e.data.action), 0);
          }
        });
      }

      buttons.push({
        text: t('Discard'),
        style: 'destructive',
        onPress: async () => {
          if (!editCampaignId) await AsyncStorage.removeItem('draft_campaign');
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
  }, [navigation, isLoading, forceClose, editCampaignId, title, shortDescription, description, location, contactNumber, externalLink, target, startDate, endDate, images]);

  const handleSwitchType = (targetType: 'Post' | 'Campaign' | 'Event') => {
    setShowSwitchMenu(false);
    if (targetType === 'Campaign') return;

    const targetScreen = targetType === 'Post' ? 'Create' : 'CreateEvent';

    let isDirty = false;
    const orig = originalValuesRef.current;

    if (editCampaignId && orig) {
      isDirty =
        title !== orig.title ||
        shortDescription !== orig.shortDescription ||
        description !== orig.description ||
        location !== orig.location ||
        contactNumber !== orig.contactNumber ||
        externalLink !== orig.externalLink ||
        target !== orig.target ||
        startDate !== orig.startDate ||
        endDate !== orig.endDate ||
        images.length !== orig.imagesCount;
    } else {
      isDirty =
        title.trim().length > 0 ||
        description.trim().length > 0 ||
        shortDescription.trim().length > 0 ||
        location.trim().length > 0 ||
        images.length > 0;
    }

    if (!isDirty) {
      setForceClose(true);
      setTimeout(() => {
        if (targetType === 'Post') navigation.navigate('Main', { screen: 'Create' });
        else navigation.replace(targetScreen);
      }, 0);
      return;
    }

    if (Platform.OS === 'web') {
      if (window.confirm('You have unsaved content. Discard and switch?')) {
        if (!editCampaignId) AsyncStorage.removeItem('draft_campaign');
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
            if (!editCampaignId) await AsyncStorage.removeItem('draft_campaign');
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
          'Image Too Large',
          'Please upload images smaller than 10 MB. Large images have been skipped.',
          [{ text: 'OK' }]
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
      Alert.alert(t('Login Required'), t('You must be logged in to create a campaign.'));
      return;
    }
    
    // Validations
    if (!title.trim() || !target.trim()) {
      Alert.alert(t('Missing Fields'), t('Campaign Title and Participant Target are required.'));
      return;
    }
    const targetNum = parseInt(target, 10);
    if (isNaN(targetNum) || targetNum <= 0) {
      Alert.alert(t('Invalid Target'), t('Please enter a valid target number.'));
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
            const { secure_url, public_id } = await uploadImage(img.uri, 'campaign_banners');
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
          // Already a Cloudinary URL (editing existing campaign)
          finalSecureUrls.push(img.uri);
          if (img.public_id) finalPublicIds.push(img.public_id);
        }
      }

      const campaignData = {
        title: title.trim(),
        shortDescription: shortDescription.trim(),
        description: description.trim(),
        category,
        targetCount: targetNum,
        startDate: startDate.trim(),
        endDate: endDate.trim(),
        location: location.trim(),
        contactNumber: contactNumber.trim(),
        externalLink: externalLink.trim(),
        images: finalSecureUrls,
        cloudinaryPublicIds: finalPublicIds,
        coverImage: finalSecureUrls[0] || null, // UI fallback handles the rest
        updatedAt: serverTimestamp(),
      };

      if (editCampaignId) {
        await updateDoc(doc(db, 'campaigns', editCampaignId), campaignData);
        showToast(t('Campaign updated successfully!'), 'success');
        navigation.goBack();
      } else {
        const newCampRef = await addDoc(collection(db, 'campaigns'), {
          ...campaignData,
          authorId: user.id,
          authorName: user.fullName || 'Anonymous',
          createdBy: user.id,
          status: 'active',
          participantsCount: 0,
          likes: [],
          comments: [],
          shares: 0,
          reportCount: 0,
          participants: [],
          createdAt: serverTimestamp(),
          isActive: true,
        });
        await AsyncStorage.removeItem('draft_campaign');
        showToast(t('Campaign created successfully! 🎉'), 'success');
        
        const navigateToCampaign = () => {
          navigation.reset({
            index: 1,
            routes: [
              { name: 'Main', params: { screen: 'Campaigns', params: { refreshFeed: Date.now() } } },
              { name: 'CampaignDetail', params: { campaignId: newCampRef.id } }
            ],
          });
        };

        if (adLoaded && interstitialAd) {
          interstitialAd.addAdEventListener(AdEventType.CLOSED, () => {
            resetInterstitialAd();
            navigateToCampaign();
          });
          interstitialAd.addAdEventListener(AdEventType.ERROR, () => {
            navigateToCampaign();
          });
          interstitialAd.show();
        } else {
          navigateToCampaign();
        }
      }
    } catch (error: any) {
      Alert.alert(t('Error'), error.message || t('Could not save campaign.'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header 
        title={editCampaignId ? t('Edit Campaign') : t('Create Campaign')}
        onTitlePress={!editCampaignId ? () => setShowSwitchMenu(true) : undefined}
        titleIcon={!editCampaignId ? 'chevron-down' : undefined}
        showBack
        onBack={() => {
          if (!isLoading && !forceClose) {
            navigation.goBack();
          }
        }}
        rightAction={() => setShowHelp(true)}
        rightIcon="help-circle-outline"
      />
      
      {!editCampaignId && (
        <SwitchTypeModal 
          visible={showSwitchMenu} 
          onClose={() => setShowSwitchMenu(false)} 
          currentType="Campaign"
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
            label={t("Campaign Title *")}
            value={title}
            onChangeText={setTitle}
            autoCapitalize="sentences"
            placeholder={t("A catchy title for your campaign")}
            icon="megaphone-outline"
            maxLength={100}
          />

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>{t("Category *")}</Text>
            <TouchableOpacity style={styles.pickerButton} onPress={() => setShowCategoryPicker(true)}>
              <Text style={[styles.pickerButtonText, !category && { color: theme.colors.textSecondary }]}>
                {category || t("Select a category")}
              </Text>
              <Ionicons name="chevron-down" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <Input
            label={t("Participant Target *")}
            value={target}
            onChangeText={setTarget}
            placeholder={t("e.g. 5000")}
            icon="people-outline"
            keyboardType="numeric"
            maxLength={10}
          />

          <CustomDatePicker
            label={t("Start Date *")}
            value={startDate}
            onChangeText={setStartDate}
          />

          <Input
            label={t("Short Description")}
            value={shortDescription}
            onChangeText={setShortDescription}
            autoCapitalize="sentences"
            placeholder={t("A quick summary (1-2 sentences)")}
            maxLength={150}
          />

          <Input
            label={t("Detailed Description")}
            value={description}
            onChangeText={setDescription}
            autoCapitalize="sentences"
            placeholder={t("Full details about this campaign")}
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
              <CustomDatePicker
                label={t("End Date")}
                value={endDate}
                onChangeText={setEndDate}
              />

              <Input
                label={t("Location")}
                value={location}
                onChangeText={setLocation}
                placeholder={t("City, State or Virtual")}
                icon="location-outline"
                autoCapitalize="sentences"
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
                label={t("External Link")}
                value={externalLink}
                onChangeText={setExternalLink}
                placeholder={t("https://...")}
                icon="link-outline"
                keyboardType="url"
                autoCapitalize="none"
                maxLength={300}
              />
            </View>
          )}

        <View style={styles.footer}>
          <Button
            title={isLoading ? (editCampaignId ? t('Updating...') : t('Creating...')) : (editCampaignId ? t('Create Campaign') : t('Create Campaign'))}
            onPress={handleCreate}
            variant="primary"
            loading={isLoading}
            size="lg"
          />
        </View>
      </KeyboardAwareScrollView>

      <SearchableSelectModal
        visible={showCategoryPicker}
        onClose={() => setShowCategoryPicker(false)}
        options={CATEGORIES}
        value={category}
        onSelect={setCategory}
        title={t("Select Category")}
      />

      <Modal visible={showHelp} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowHelp(false)}>
        <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: Math.max(insets.top, 10), paddingBottom: theme.spacing.md, paddingHorizontal: theme.spacing.md, backgroundColor: theme.colors.primary }}>
            <TouchableOpacity onPress={() => setShowHelp(false)} style={{ padding: theme.spacing.xs, marginRight: theme.spacing.sm }}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={{ ...theme.typography.heading3, color: '#FFFFFF', flex: 1 }}>{t("Campaign Guidelines")}</Text>
          </View>
          <ScrollView contentContainerStyle={{ padding: theme.spacing.md, paddingBottom: 120 }}>
            <Text style={{ ...theme.typography.heading3, color: theme.colors.primary, marginBottom: theme.spacing.xs }}>{t("Creating a Campaign")}</Text>
            <Text style={{ color: theme.colors.text, lineHeight: 22, marginBottom: theme.spacing.md }}>
              • {t("Titles and descriptions should be clear and concise.")}{'\n'}
              • {t("A campaign target defines how many participants you aim to mobilize.")}{'\n'}
              • {t("Relevant images can significantly boost engagement.")}{'\n'}
              • {t("You can edit or delete your campaign later if needed.")}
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
}));

export default CreateCampaignScreen;
