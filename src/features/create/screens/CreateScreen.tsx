import React, { useState, useEffect } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';
import { NotFoundView } from '../../../shared/components/NotFoundView';
import Avatar from '../../../shared/components/Avatar';

import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Alert, TextInput, Image, Platform, Modal
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Header, Button, YoutubePlayer, SwitchTypeModal } from '../../../shared/components';
import { showToast } from '../../../shared/components/Toast';
import { useAuthStore } from '../../../store/useAuthStore';
import { useTranslation } from '../../../core/i18n';
import { uploadImage } from '../../../core/cloudinary';
import { db } from '../../../core/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AdEventType, InterstitialAd } from 'react-native-google-mobile-ads';
import { preloadInterstitialAd, resetInterstitialAd } from '../../../core/admob';

type PostType = 'text' | 'image' | 'video' | 'poll';

const TYPE_TABS: { type: PostType; icon: keyof typeof Ionicons.glyphMap; label: string }[] = [
  { type: 'text', icon: 'text', label: 'Text' },
  { type: 'image', icon: 'image', label: 'Image' },
  { type: 'video', icon: 'play-circle', label: 'Video' },
  { type: 'poll', icon: 'bar-chart', label: 'Poll' },
];

const CreateScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { t } = useTranslation();

  const navigation = useNavigation<any>();
  const { isAuthenticated, user } = useAuthStore();
  const [postType, setPostType] = useState<PostType>('text');
  const [content, setContent] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [isPosting, setIsPosting] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [forceClose, setForceClose] = useState(false);
  const [showSwitchMenu, setShowSwitchMenu] = useState(false);

  const [interstitialAd, setInterstitialAd] = useState<InterstitialAd | null>(null);
  const [adLoaded, setAdLoaded] = useState(false);

  useEffect(() => {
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

  useEffect(() => {
    // Load draft if available
    AsyncStorage.getItem('draft_post').then(draft => {
      if (draft) {
        try {
          const data = JSON.parse(draft);
          if (data.postType) setPostType(data.postType);
          if (data.content) setContent(data.content);
          if (data.videoUrl) setVideoUrl(data.videoUrl);
          if (data.images) setImages(data.images);
          if (data.pollQuestion) setPollQuestion(data.pollQuestion);
          if (data.pollOptions) setPollOptions(data.pollOptions);
        } catch (e) {
          console.error('Failed to parse draft', e);
        }
      }
    });
  }, []);

  // Unsaved changes guard — intercepts back button, swipe, and close (X) button
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e: any) => {
      if (isPosting || forceClose) return; // Submitting or manually closing — don't block

      const isDirty =
        content.trim().length > 0 ||
        images.length > 0 ||
        videoUrl.trim().length > 0 ||
        pollQuestion.trim().length > 0 ||
        pollOptions.some(o => o.trim().length > 0);

      if (!isDirty) return;

      e.preventDefault(); // Stop navigation!

      if (Platform.OS === 'web') {
        const discard = window.confirm('You have unsaved content. Discard changes?');
        if (discard) {
          AsyncStorage.removeItem('draft_post').then(() => {
            navigation.dispatch(e.data.action);
          });
        }
        return;
      }

      const buttons: any[] = [
        { text: 'Keep Editing', style: 'cancel' },
        {
          text: 'Save as Draft',
          onPress: async () => {
            const draft = { postType, content, videoUrl, images, pollQuestion, pollOptions };
            await AsyncStorage.setItem('draft_post', JSON.stringify(draft));
            setForceClose(true);
            setTimeout(() => navigation.dispatch(e.data.action), 0);
          }
        },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem('draft_post');
            setForceClose(true);
            setTimeout(() => navigation.dispatch(e.data.action), 0);
          },
        },
      ];

      Alert.alert(
        'Discard Post?',
        'You have unsaved content. What would you like to do?',
        buttons,
      );
    });
    return unsubscribe;
  }, [navigation, isPosting, forceClose, content, images, videoUrl, pollQuestion, pollOptions]);

  const handleClose = () => {
    const isDirty =
      content.trim().length > 0 ||
      images.length > 0 ||
      videoUrl.trim().length > 0 ||
      pollQuestion.trim().length > 0 ||
      pollOptions.some(o => o.trim().length > 0);

    if (!isDirty) {
      if (navigation.canGoBack()) navigation.goBack();
      else navigation.navigate('Home');
      return;
    }

    if (Platform.OS === 'web') {
      const discard = window.confirm('You have unsaved content. Discard changes?');
      if (discard) {
        AsyncStorage.removeItem('draft_post').then(() => {
          setForceClose(true);
          setTimeout(() => {
            if (navigation.canGoBack()) navigation.goBack();
            else navigation.navigate('Home');
          }, 0);
        });
      }
      return;
    }

    Alert.alert(
      'Discard Post?',
      'You have unsaved content. What would you like to do?',
      [
        { text: 'Keep Editing', style: 'cancel' },
        {
          text: 'Save as Draft',
          onPress: async () => {
            const draft = { postType, content, videoUrl, images, pollQuestion, pollOptions };
            await AsyncStorage.setItem('draft_post', JSON.stringify(draft));
            setForceClose(true);
            setTimeout(() => navigation.goBack(), 0);
          }
        },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem('draft_post');
            setForceClose(true);
            setTimeout(() => {
              if (navigation.canGoBack()) navigation.goBack();
              else navigation.navigate('Home');
            }, 0);
          },
        },
      ]
    );
  };

  const handleSwitchType = (targetType: 'Post' | 'Campaign' | 'Event') => {
    setShowSwitchMenu(false);
    if (targetType === 'Post') return;

    const targetScreen = targetType === 'Campaign' ? 'CreateCampaign' : 'CreateEvent';

    const isDirty =
      content.trim().length > 0 ||
      images.length > 0 ||
      videoUrl.trim().length > 0 ||
      pollQuestion.trim().length > 0 ||
      pollOptions.some(o => o.trim().length > 0);

    if (!isDirty) {
      setTimeout(() => navigation.navigate(targetScreen as any), 0);
      return;
    }

    if (Platform.OS === 'web') {
      if (window.confirm('You have unsaved content. Discard and switch?')) {
        AsyncStorage.removeItem('draft_post').then(() => {
          setTimeout(() => navigation.navigate(targetScreen as any), 0);
        });
      }
      return;
    }

    Alert.alert(
      'Discard Post?',
      'You have unsaved content. Switch anyway?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard & Switch',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.removeItem('draft_post');
            setTimeout(() => navigation.navigate(targetScreen as any), 0);
          },
        },
      ]
    );
  };

  const extractVideoId = (url: string) => {
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))((\w|-){11})/);
    return match ? match[1] : null;
  };

  const pickImage = async () => {
    if (images.length >= 6) {
      showAlert('Limit Reached', t('You can attach up to 6 images.'));
      return;
    }
    const permResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permResult.granted) {
      showAlert('Permission Denied', 'We need gallery access to attach images to your post.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 6 - images.length,
      quality: 0.6,
    });
    if (!result.canceled && result.assets) {
      const newImages = result.assets.map(a => a.uri);
      setImages(prev => [...prev, ...newImages].slice(0, 6));
    }
  };

  const cropImage = async (idx: number) => {
    const permResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permResult.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]) {
      setImages(prev => prev.map((img, i) => i === idx ? result.assets[0].uri : img));
    }
  };

  const removeImage = (idx: number) => {
    setImages(prev => prev.filter((_, i) => i !== idx));
  };

  const updatePollOption = (idx: number, value: string) => {
    setPollOptions(prev => prev.map((opt, i) => i === idx ? value : opt));
  };

  const addPollOption = () => {
    if (pollOptions.length < 4) setPollOptions(prev => [...prev, '']);
  };

  const showAlert = (title: string, msg: string, onOk?: () => void) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}: ${msg}`);
      onOk?.();
    } else {
      Alert.alert(title, msg, onOk ? [{ text: 'OK', onPress: onOk }] : undefined);
    }
  };

  const handlePost = async () => {
    if (!content.trim() && postType !== 'poll' && images.length === 0) {
      showAlert('Empty Post', "What's on your mind? Add some content or an image first.");
      return;
    }
    if (content.length > 2000) {
      showAlert('Post Too Long', "Your post exceeds the maximum length of 2000 characters.");
      return;
    }
    if (postType === 'poll' && !pollQuestion.trim()) {
      showAlert('Missing Question', 'Please enter a poll question.');
      return;
    }

    setIsPosting(true);

    try {
      // 1. Upload images to Cloudinary (if any)
      const uploadedImageUrls: string[] = [];
      for (const localUri of images) {
        try {
          console.log(`[AUDIT] Starting upload for ${localUri}`);
          const { secure_url: secureUrl } = await uploadImage(localUri, 'cjp_posts');
          console.log(`[AUDIT] Upload successful. Secure URL: ${secureUrl}`);
          // SAFETY: Only accept https:// URLs — never save local file paths to Firestore
          if (secureUrl && secureUrl.startsWith('https://')) {
            uploadedImageUrls.push(secureUrl);
          } else {
            console.error(`[AUDIT] Invalid URL returned from Cloudinary: ${secureUrl}`);
            setIsPosting(false);
            showToast('Image upload returned invalid URL. Please try again.', 'error');
            return;
          }
        } catch (uploadErr: any) {
          console.error(`[AUDIT] Cloudinary upload failed:`, uploadErr);
          setIsPosting(false);
          showToast(`Image upload failed: ${uploadErr.message || 'Unknown error'}`, 'error');
          return; // Abort post creation completely!
        }
      }

      const extractedTextVideoId = extractVideoId(content);
      const finalPostType = (postType === 'text' && extractedTextVideoId) ? 'video' : postType;
      const finalVideoLink = (postType === 'video' && videoUrl) 
        ? videoUrl 
        : (postType === 'text' && extractedTextVideoId) 
          ? `https://www.youtube.com/watch?v=${extractedTextVideoId}` 
          : undefined;

      // 2. Save post metadata to Firestore
      const newPostRef = await addDoc(collection(db, 'posts'), {
        authorId: user?.id ?? '',
        authorName: user?.fullName ?? 'Anonymous',
        authorPhoto: user?.profilePhoto ?? '',
        content: content.trim(),
        type: finalPostType,
        images: uploadedImageUrls,
        createdAt: serverTimestamp(),
        likes: [],
        comments: [],
        ...(finalVideoLink ? { videoLink: finalVideoLink } : {}),
        ...(finalPostType === 'poll' && pollQuestion
          ? {
              poll: {
                question: pollQuestion,
                options: pollOptions
                  .filter((o) => o.trim())
                  .map((text) => ({ text, votes: [] })),
                expiresAt: '',
              },
            }
          : {}),
      });

      setIsPosting(false);
      // Reset form
      setContent('');
      setImages([]);
      setVideoUrl('');
      setPollQuestion('');
      setPollOptions(['', '']);
      await AsyncStorage.removeItem('draft_post');
      showToast('Post created successfully! 🎉', 'success');
      
      const navigateToPost = () => {
        navigation.reset({
          index: 1,
          routes: [
            { name: 'Main', params: { screen: 'Home', params: { refreshFeed: Date.now() } } },
            { name: 'PostDetail', params: { postId: newPostRef.id } }
          ],
        });
      };

      if (adLoaded && interstitialAd) {
        interstitialAd.addAdEventListener(AdEventType.CLOSED, () => {
          resetInterstitialAd();
          navigateToPost();
        });
        interstitialAd.addAdEventListener(AdEventType.ERROR, () => {
          navigateToPost();
        });
        interstitialAd.show();
      } else {
        navigateToPost();
      }
    } catch (error: any) {
      setIsPosting(false);
      console.error('Post creation failed:', error);
    }
  };

  const insets = useSafeAreaInsets();

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
          <Header title={t('Create Post')} showBack leftIcon="close" onBack={handleClose} />
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.xl }}>
            <Ionicons name="create-outline" size={80} color={theme.colors.textSecondary} />
            <Text style={{ ...theme.typography.heading2, color: theme.colors.text, marginTop: theme.spacing.md }}>{t('Have your say')}</Text>
            <Text style={{ color: theme.colors.textSecondary, textAlign: 'center', marginTop: theme.spacing.sm, marginBottom: theme.spacing.xl }}>
              {t('Log in to post your thoughts, share images, or create polls for the CJP community.')}
            </Text>
            <Button title={t('Log In / Sign Up')} onPress={() => navigation.navigate('Auth')} style={{ width: '100%' }} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <Header 
        title={t('Create Post')}
        onTitlePress={() => setShowSwitchMenu(true)}
        titleIcon="chevron-down"
        showBack
        leftIcon="close"
        onBack={handleClose}
        rightAction={() => setShowHelp(true)}
        rightIcon="help-circle-outline"
      />

      <SwitchTypeModal 
        visible={showSwitchMenu} 
        onClose={() => setShowSwitchMenu(false)} 
        currentType="Post"
        onSelect={handleSwitchType}
      />


      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* Author Row */}
        <View style={styles.authorRow}>
          <View style={styles.authorAvatar}>
            <Avatar 
              uri={user?.profilePhoto} 
              userId={user?.id}
              fallback={user?.fullName}
              style={{ width: '100%', height: '100%', borderRadius: 24 }}
            />
          </View>
          <View>
            <Text style={styles.authorName}>{user?.fullName || 'User'}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 }}>
              <View style={styles.publicBadgeInline}>
                <Ionicons name="globe-outline" size={10} color={theme.colors.textSecondary} />
                <Text style={styles.publicTextInline}>{t('Public')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Content Input */}
        <TextInput
          style={styles.contentInput}
          placeholder={
            postType === 'poll' ? t('Write a caption (optional)...') :
            postType === 'video' ? t('Write something about this YouTube video...') :
            t("What's on your mind?")
          }
          placeholderTextColor={theme.colors.textSecondary}
          value={content}
          onChangeText={setContent}
          multiline
          autoFocus={postType !== 'poll'}
          autoCapitalize="sentences"
          maxLength={1000}
        />

        {/* Action Buttons */}
        <View style={styles.actionsToolbar}>
          {TYPE_TABS.map(tab => (
            <TouchableOpacity
              key={tab.type}
              style={[styles.actionBtn, postType === tab.type && styles.actionBtnActive]}
              onPress={() => {
                setPostType(tab.type);
                if (tab.type === 'image' && images.length === 0) {
                  pickImage();
                }
              }}
            >
              <Ionicons
                name={tab.icon}
                size={20}
                color={postType === tab.type ? theme.colors.primary : theme.colors.textSecondary}
              />
              <Text style={[styles.actionBtnText, postType === tab.type && styles.actionBtnTextActive]}>
                {t(tab.label)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Text Post YouTube Preview */}
        {postType === 'text' && extractVideoId(content) && (
          <View style={styles.videoPreview}>
            <YoutubePlayer height={200} videoId={extractVideoId(content)!} />
          </View>
        )}

        {/* Image Picker */}
        {postType === 'image' && (
          <View style={styles.imageSection}>
            <View style={styles.imageGrid}>
              {images.map((uri, idx) => (
                <View key={idx} style={[
                  styles.imageThumbnailWrap,
                  images.length === 1 ? { width: '100%', height: 250 } : 
                  images.length === 2 ? { width: '48%', height: 200 } : 
                  { width: '31%', height: 120 }
                ]}>
                  <Image source={{ uri }} style={styles.imageThumbnail} />
                  <View style={styles.imageActions}>
                    <TouchableOpacity style={styles.actionImageBtn} onPress={() => cropImage(idx)}>
                      <Ionicons name="crop" size={16} color="#fff" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionImageBtn} onPress={() => removeImage(idx)}>
                      <Ionicons name="trash" size={16} color="#fff" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
              {images.length < 6 && (
                <TouchableOpacity style={styles.addImageBtn} onPress={pickImage}>
                  <Ionicons name="add" size={28} color={theme.colors.textSecondary} />
                  <Text style={styles.addImageText}>{t('Add Photo')}</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {postType === 'video' && (
          <View style={styles.videoSectionContainer}>
            <View style={styles.videoSection}>
              <Ionicons name="logo-youtube" size={18} color="#FF0000" />
              <TextInput
                style={styles.videoInput}
                placeholder={t('Paste YouTube video URL here...')}
                placeholderTextColor={theme.colors.textSecondary}
                value={videoUrl}
                onChangeText={setVideoUrl}
                keyboardType="url"
                autoCapitalize="none"
                maxLength={200}
              />
            </View>
            {extractVideoId(videoUrl) && (
              <View style={styles.videoPreview}>
                <YoutubePlayer height={200} videoId={extractVideoId(videoUrl)!} />
              </View>
            )}
          </View>
        )}

        {/* Poll Builder */}
        {postType === 'poll' && (
          <View style={styles.pollSection}>
            <TextInput
              style={styles.pollQuestion}
              placeholder={t('Ask a question...')}
              placeholderTextColor={theme.colors.textSecondary}
              value={pollQuestion}
              onChangeText={setPollQuestion}
              autoFocus
              autoCapitalize="sentences"
              maxLength={200}
              underlineColorAndroid="transparent"
            />
            <Text style={styles.pollOptionsLabel}>{t('Options')}</Text>
            {pollOptions.map((opt, idx) => (
              <View key={idx} style={styles.pollOptionRow}>
                <View style={styles.pollOptionNum}>
                  <Text style={styles.pollOptionNumText}>{idx + 1}</Text>
                </View>
                <TextInput
                  style={styles.pollOptionInput}
                  placeholder={`${t('Option')} ${idx + 1}`}
                  placeholderTextColor={theme.colors.textSecondary}
                  value={opt}
                  onChangeText={v => updatePollOption(idx, v)}
                  autoCapitalize="sentences"
                  maxLength={50}
                />
              </View>
            ))}
            {pollOptions.length < 4 && (
              <TouchableOpacity style={styles.addOptionBtn} onPress={addPollOption}>
                <Ionicons name="add-circle-outline" size={18} color={theme.colors.primary} />
                <Text style={styles.addOptionText}>{t('Add Option')}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>

      {/* Post Button */}
      <View style={styles.footer}>
        <Button
          title={isPosting ? t('Posting...') : t('Post Now')}
          onPress={handlePost}
          variant="primary"
          loading={isPosting}
          size="lg"
        />
      </View>

      {/* Help Modal */}
      <Modal visible={showHelp} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowHelp(false)}>
        <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
          <Header title={t('Guidelines & Help')} showBack leftIcon="close" onBack={() => setShowHelp(false)} />
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.helpHeading}>{t('Post Guidelines')}</Text>
            <Text style={styles.helpText}>• {t('Text limit is 1000 characters.')}</Text>
            <Text style={styles.helpText}>• {t('You can attach up to 6 images. Use the crop tool to frame it nicely.')}</Text>
            <Text style={styles.helpText}>• {t('Video links must be from YouTube. Ensure they are valid watch URLs.')}</Text>
            <Text style={styles.helpText}>• {t('Polls can have up to 4 options.')}</Text>
            <Text style={styles.helpHeading}>{t('Community Standards & Reporting')}</Text>
            <Text style={styles.helpText}>{t('Respect others. If any post hurts sentiments, incites violence, or breaks rules, please use the "Report" button on the post. Users can report posts and comments. Authors can edit or delete their own posts and comments at any time.')}</Text>
            <View style={{ marginTop: 24, gap: 12 }}>
              <Button title={t('Privacy Policy')} variant="secondary" onPress={() => { setShowHelp(false); navigation.navigate('PrivacyPolicy'); }} />
              <Button title={t('Terms & Conditions')} variant="secondary" onPress={() => { setShowHelp(false); navigation.navigate('TermsAndConditions'); }} />
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      </View>
    </SafeAreaView>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  publicBadgeInline: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: theme.colors.border, borderRadius: theme.borderRadius.full,
    paddingHorizontal: 6, paddingVertical: 2,
  },
  publicTextInline: { color: theme.colors.textSecondary, fontSize: 10, fontWeight: '600' },
  actionsToolbar: {
    flexDirection: 'row', gap: theme.spacing.md, marginBottom: theme.spacing.lg,
    paddingTop: theme.spacing.sm, borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 12, borderRadius: theme.borderRadius.full, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
  actionBtnActive: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primary + '11' },
  actionBtnText: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: '600' },
  actionBtnTextActive: { color: theme.colors.primary },

  content: { padding: theme.spacing.md, paddingBottom: 120 },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, marginBottom: theme.spacing.md },
  authorAvatar: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: theme.colors.primary + '33', alignItems: 'center', justifyContent: 'center',
  },
  authorAvatarText: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 18 },
  authorName: { color: theme.colors.text, fontWeight: '600', fontSize: 15 },
  authorId: { color: theme.colors.textSecondary, fontSize: 12 },
  contentInput: {
    color: theme.colors.text, fontSize: 16, lineHeight: 24, minHeight: 120,
    textAlignVertical: 'top', marginBottom: theme.spacing.md,
  },
  imageSection: { marginTop: theme.spacing.sm },
  imageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  imageThumbnailWrap: { position: 'relative', overflow: 'hidden', borderRadius: theme.borderRadius.md },
  imageThumbnail: { width: '100%', height: '100%', backgroundColor: theme.colors.border, resizeMode: 'cover' },
  imageActions: { position: 'absolute', top: 8, right: 8, flexDirection: 'row', gap: 6 },
  actionImageBtn: { backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 20, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  addImageBtn: {
    width: 100, height: 100, backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: theme.colors.border,
    alignItems: 'center', justifyContent: 'center', borderStyle: 'dashed',
  },
  addImageText: { color: theme.colors.textSecondary, fontSize: 11, marginTop: 4 },
  imageCount: { color: theme.colors.textSecondary, fontSize: 12, marginTop: theme.spacing.sm },
  videoSectionContainer: { gap: theme.spacing.sm },
  videoSection: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
  },
  videoInput: { flex: 1, color: theme.colors.text, fontSize: 14 },
  videoPreview: { borderRadius: theme.borderRadius.md, overflow: 'hidden', backgroundColor: 'black' },
  pollSection: { gap: theme.spacing.sm },
  pollQuestion: {
    color: theme.colors.text, fontSize: 18, fontWeight: '600',
    borderBottomWidth: 2, borderBottomColor: theme.colors.primary, 
    paddingVertical: theme.spacing.sm, minHeight: 48,
    marginBottom: theme.spacing.sm,
  },
  pollOptionsLabel: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600' },
  pollOptionRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  pollOptionNum: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: theme.colors.primary + '33', alignItems: 'center', justifyContent: 'center',
  },
  pollOptionNumText: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 13 },
  pollOptionInput: {
    flex: 1, color: theme.colors.text, fontSize: 15,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md, height: 48,
  },
  addOptionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  addOptionText: { color: theme.colors.primary, fontSize: 14, fontWeight: '600' },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: theme.colors.background, borderTopWidth: 1,
    borderTopColor: theme.colors.border, padding: theme.spacing.md,
  },
  helpHeading: { ...theme.typography.heading3, color: theme.colors.text, marginTop: theme.spacing.lg, marginBottom: theme.spacing.xs },
  helpText: { color: theme.colors.textSecondary, fontSize: 15, lineHeight: 22, marginBottom: theme.spacing.xs },
}));

export default CreateScreen;
