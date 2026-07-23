import { TextInput, KeyboardAvoidingView, Platform, FlatList, ListRenderItemInfo, Keyboard } from 'react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Share,
  Image,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';

import {
Ionicons } from '@expo/vector-icons';
import {
useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { makeStyles, useAppTheme } from '../../../core/theme';
import { formatTimeAgo } from '../../../core/timeUtils';
import {
SkeletonLoader } from '../../../shared/components/SkeletonLoader';
import { Header } from '../../../shared/components/Header';
import { Avatar } from '../../../shared/components/Avatar';
import { UserName } from '../../../shared/components/UserName';
import {
ReportModal } from '../../../shared/components/ReportModal';
import {
OptionsSheet } from '../../../shared/components/OptionsSheet';
import {
NotFoundView } from '../../../shared/components/NotFoundView';
import { ActionMenu, ActionMenuItem } from '../../../shared/components/ActionMenu';
import type { Campaign, RootStackParamList } from '../../../shared/types';
import {
db } from '../../../core/firebase';
import {
doc, onSnapshot, deleteDoc, Timestamp, collection, serverTimestamp, getDoc, setDoc, updateDoc, arrayUnion, increment } from 'firebase/firestore';
import {
submitReport } from '../../../core/reportService';
import {
showToast } from '../../../shared/components/Toast';
import {
useAuthStore } from '../../../store/useAuthStore';
import {
getOptimizedCloudinaryUrl } from '../../../core/imageOptimizer';
import {
deleteImagesFromCloudinary } from '../../../core/cloudinary';
import {
ImageViewer } from '../../../shared/components/ImageViewer';

type ScreenRouteProp = RouteProp<RootStackParamList, 'CampaignDetail'>;
type NavProp = NativeStackNavigationProp<RootStackParamList>;

const ProgressBar: React.FC<{ progress: number }> = ({ progress }) => {
  const theme = useAppTheme();
  const styles = useStyles();

  const clamped = Math.min(Math.max(progress, 0), 1);
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${clamped * 100}%` }]} />
    </View>
  );
};

interface StatBadgeProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}

const StatBadge: React.FC<StatBadgeProps> = ({ icon, label, value }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  return (
  <View style={styles.statBadge}>
    <Ionicons name={icon} size={20} color={theme.colors.primary} />
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
  );
};

export const CampaignDetailScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<NavProp>();
  const route = useRoute<ScreenRouteProp>();
  const { campaignId } = route.params;
  const { user } = useAuthStore();
  
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [joined, setJoined] = useState(false);
  const [joiningLoading, setJoiningLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [reportVisible, setReportVisible] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [commentMenuVisible, setCommentMenuVisible] = useState(false);
  const [commentMenuOptions, setCommentMenuOptions] = useState<ActionMenuItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = React.useRef<any>(null);
  const { t } = require('../../../core/i18n').useTranslation();


  React.useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setIsInputFocused(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setIsInputFocused(false);
      inputRef.current?.blur();
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  React.useEffect(() => {
    // Check if saved
    if (user && campaignId) {
      const checkSaved = async () => {
        const savedDoc = await getDoc(doc(db, `users/${user.id}/savedCampaigns`, campaignId));
        setIsSaved(savedDoc.exists());
      };
      checkSaved();
    }
  }, [user, campaignId]);

  const daysLeft = React.useMemo(() => {
    if (!campaign?.endDate) return campaign?.isActive ? 45 : 0;
    const end = new Date(campaign.endDate).getTime();
    const now = new Date().getTime();
    const diff = end - now;
    return diff > 0 ? Math.ceil(diff / (1000 * 3600 * 24)) : 0;
  }, [campaign]);

  const handleJoin = React.useCallback(async () => {
    if (!user) {
      showToast('Please login to join this campaign', 'error');
      return;
    }
    if (joined) {
      showToast('You have already joined this campaign! ✅', 'info');
      return;
    }
    if (joiningLoading) return;
    setJoiningLoading(true);
    try {
      // Check if already in participants (prevents double increment)
      const snap = await getDoc(doc(db, 'campaigns', campaignId));
      const currentParticipants: string[] = snap.data()?.participants ?? [];
      if (currentParticipants.includes(user.id)) {
        setJoined(true);
        showToast('You have already joined this campaign! ✅', 'info');
        setJoiningLoading(false);
        return;
      }
      await updateDoc(doc(db, 'campaigns', campaignId), {
        participants: arrayUnion(user.id),
        participantsCount: increment(1),
      });
      setJoined(true);
      showToast('🎉 Successfully joined the campaign!', 'success');
    } catch (e) {
      showToast('Failed to join. Please try again.', 'error');
    } finally {
      setJoiningLoading(false);
    }
  }, [user, joined, joiningLoading, campaignId]);

  const progress = useMemo(() => {
    if (!campaign) return 0;
    const count = campaign.participantsCount || campaign.participants?.length || 0;
    return count / (campaign.targetCount || 1);
  }, [campaign]);

  const handleShare = useCallback(async () => {
    if (!campaign) return;
    const url = `https://play.google.com/store/apps/details?id=cockroachjantaparty.app`;
    await Share.share({
      message: `${campaign.title}\n\nJoin this campaign on CJP App:\n${url}`,
      url: url,
    });
  }, [campaign]);

  const handleOptions = useCallback(() => {
    if (!campaign) return;
    if (!user) {
      showToast('Please login to continue', 'error');
      return;
    }
    setOptionsVisible(true);
  }, [campaign, user]);

  const handleDeleteCampaign = useCallback(async () => {
    if (!campaign) return;
    Alert.alert('Delete Campaign', 'This cannot be undone. Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            if (campaign.cloudinaryPublicIds && campaign.cloudinaryPublicIds.length > 0) {
              await deleteImagesFromCloudinary(campaign.cloudinaryPublicIds);
            }
            await deleteDoc(doc(db, 'campaigns', campaign.id));
            navigation.goBack();
            showToast('Campaign deleted successfully', 'success');
          } catch (error) {
            console.error('Delete error:', error);
            showToast('Failed to delete campaign', 'error');
          }
        },
      },
    ]);
  }, [campaign, navigation]);

  const handleToggleSave = useCallback(async () => {
    if (!campaign || !user) return;
    const ref = doc(db, `users/${user.id}/savedCampaigns`, campaign.id);
    if (isSaved) {
      await deleteDoc(ref);
      setIsSaved(false);
      showToast('Removed from Saved', 'success');
    } else {
      await setDoc(ref, { savedAt: serverTimestamp() });
      setIsSaved(true);
      showToast('Saved to your profile', 'success');
    }
  }, [campaign, user, isSaved]);

  // Build options for the sheet based on ownership
  const sheetOptions = useMemo(() => {
    if (!campaign || !user) return [];
    const isOwner = user.id === campaign.authorId || user.id === campaign.createdBy;
    if (isOwner) {
      return [
        {
          label: 'Edit Campaign',
          icon: 'create-outline' as const,
          onPress: () => navigation.navigate('CreateCampaign', { editCampaignId: campaign.id }),
        },
        {
          label: 'Share Campaign',
          icon: 'share-social-outline' as const,
          onPress: handleShare,
        },
        {
          label: 'Delete Campaign',
          icon: 'trash-outline' as const,
          destructive: true,
          onPress: handleDeleteCampaign,
        },
      ];
    }
    return [
      {
        label: isSaved ? 'Remove from Saved' : 'Save Campaign',
        icon: (isSaved ? 'bookmark' : 'bookmark-outline') as any,
        onPress: handleToggleSave,
      },
      {
        label: 'Share Campaign',
        icon: 'share-social-outline' as const,
        onPress: handleShare,
      },
      {
        label: 'Report Campaign',
        icon: 'flag-outline' as const,
        destructive: true,
        onPress: () => setReportVisible(true),
      },
    ];
  }, [campaign, user, isSaved, handleToggleSave, handleDeleteCampaign, handleShare]);

  React.useEffect(() => {
    if (!campaignId) return;
    const unsub = onSnapshot(doc(db, 'campaigns', campaignId), (docSnap) => {
      if (docSnap.exists()) {
        const docData = docSnap.data();
        if (docData.isHidden) {
          setIsNotFound(true);
        } else {
          const participants: string[] = docData.participants ?? [];
          setCampaign({
            id: docSnap.id,
            title: docData.title ?? '',
            shortDescription: docData.shortDescription ?? '',
            description: docData.description ?? '',
            category: docData.category ?? '',
            startDate: docData.startDate ?? '',
            endDate: docData.endDate ?? '',
            location: docData.location ?? '',
            contactNumber: docData.contactNumber ?? '',
            externalLink: docData.externalLink ?? '',
            coverImage: docData.coverImage ?? docData.banner ?? '',
            images: docData.images ?? docData.media ?? [],
            participants,
            participantsCount: docData.participantsCount ?? participants.length,
            targetCount: docData.targetCount ?? 0,
            createdAt: docData.createdAt instanceof Timestamp ? docData.createdAt.toDate().toISOString() : new Date().toISOString(),
            isActive: docData.isActive ?? true,
            authorId: docData.authorId,
            createdBy: docData.createdBy,
            authorName: docData.authorName,
            comments: docData.comments ?? [],
          } as Campaign);
          // Sync joined state from Firestore participants
          if (user?.id) setJoined(participants.includes(user.id));
        }
      } else {
        setIsNotFound(true);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [campaignId, user?.id]);

  
  const handleAddComment = async () => {
    if (!inputText.trim() || !user || !campaign) return;
    setIsSubmitting(true);
    try {
      // Safe ID generation — crypto.randomUUID() may fail on some Android versions
      const safeId = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const newComment = {
        id: safeId,
        userId: user.id,
        userName: user.fullName || 'User',
        userPhoto: user.profilePhoto || '',
        content: inputText.trim(),
        createdAt: new Date().toISOString(),
      };
      const ref = doc(db, 'campaigns', campaign.id);
      await updateDoc(ref, {
        comments: arrayUnion(newComment),
      });
      setInputText('');
      showToast('Comment added', 'success');
    } catch (error: any) {
      console.error('Error adding comment:', error);
      showToast(`Failed to add comment: ${error?.message || 'Unknown error'}`, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommentOptions = (comment: any) => {
    const isCommentAuthor = user?.id === comment.userId;
    const options: ActionMenuItem[] = [];

    if (isCommentAuthor || user?.id === campaign?.authorId || user?.id === campaign?.createdBy) {
      options.push({ label: 'Delete', isDestructive: true, onPress: () => {
        const deleteComment = async () => {
          if(!campaign) return;
          try {
            await updateDoc(doc(db, 'campaigns', campaign.id), {
              comments: campaign.comments?.filter((c: any) => c.id !== comment.id) || []
            });
            showToast('Comment deleted', 'success');
          } catch (e) {
            showToast('Failed to delete comment', 'error');
          }
        };

        if (Platform.OS === 'web') {
          const confirmed = window.confirm('Are you sure?');
          if (confirmed) {
            deleteComment();
          }
        } else {
          Alert.alert('Delete Comment', 'Are you sure?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: deleteComment }
          ]);
        }
      } });
    }

    if (!isCommentAuthor) {
      options.push({ label: 'Report', onPress: () => {
        Alert.alert('Reported', 'This comment has been reported for review.');
      } });
    }

    setCommentMenuOptions(options);
    setCommentMenuVisible(true);
  };

  const renderComment = ({ item }: ListRenderItemInfo<any>) => {
    return (
      <View style={styles.commentItem}>
        <View style={styles.commentAvatar}>
          <Avatar uri={item.userPhoto} userId={item.userId} fallback={item.userName} style={styles.commentAvatarImg} />
        </View>
        <View style={styles.commentContent}>
          <View style={styles.commentBubble}>
            <View style={styles.commentHeaderRow}>
              <UserName userId={item.userId} fallbackName={item.userName} style={styles.commentAuthorName} />
              <TouchableOpacity onPress={() => handleCommentOptions(item)} hitSlop={10} style={styles.moreButton}>
                <Ionicons name="ellipsis-horizontal" size={16} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.commentText}>{item.content}</Text>
          </View>
          <View style={styles.commentFooterRow}>
            <Text style={styles.commentTimestamp}>{formatTimeAgo(item.createdAt, t)}</Text>
          </View>
        </View>
      </View>
    );
  };

  if (isNotFound) {
    return <NotFoundView title="Campaign Not Found" message="This campaign may have been deleted or doesn't exist." />;
  }

  if (loading || !campaign) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
        <View style={styles.container}>
          <SkeletonLoader width="100%" height={240} borderRadius={0} />
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <SkeletonLoader width="80%" height={28} borderRadius={theme.borderRadius.sm} />
            <SkeletonLoader width="100%" height={16} borderRadius={theme.borderRadius.sm} />
            <SkeletonLoader width="100%" height={16} borderRadius={theme.borderRadius.sm} />
            <SkeletonLoader width="60%" height={16} borderRadius={theme.borderRadius.sm} />
            <View style={{ flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.md }}>
              <SkeletonLoader width={100} height={80} borderRadius={theme.borderRadius.md} />
              <SkeletonLoader width={100} height={80} borderRadius={theme.borderRadius.md} />
              <SkeletonLoader width={100} height={80} borderRadius={theme.borderRadius.md} />
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const coverImageUrl = (campaign.coverImage?.startsWith('https://') ? campaign.coverImage : null)
    || (campaign.images?.[0]?.startsWith('https://') ? campaign.images[0] : null);
  const participantCount = campaign.participantsCount ?? campaign.participants?.length ?? 0;

  const formatShortDate = (dateString: string | undefined, fallbackIso: string) => {
    try {
      const d = new Date(dateString || fallbackIso);
      if (isNaN(d.getTime())) return 'TBA';
      return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    } catch {
      return 'TBA';
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header 
        title="Campaign Detail" 
        showBack 
        onBack={() => navigation.goBack()}
        rightIcon="ellipsis-horizontal"
        rightAction={handleOptions}
      />
      <View style={styles.container}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Banner */}
          {coverImageUrl ? (
            <Image source={{ uri: getOptimizedCloudinaryUrl(coverImageUrl, 800) }} style={{ width: '100%', height: 240, resizeMode: 'cover' }} />
          ) : (
            <Image source={{ uri: 'https://res.cloudinary.com/dpz3apqug/image/upload/v1782453132/cjp_defaults/default_campaign_banner.jpg' }} style={{ width: '100%', height: 240, resizeMode: 'cover' }} />
          )}

          {/* Content */}
          <View style={styles.content}>
            {/* Status */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: campaign.isActive
                      ? 'rgba(34, 197, 94, 0.15)'
                      : 'rgba(156, 163, 175, 0.15)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: campaign.isActive
                        ? theme.colors.success
                        : theme.colors.textSecondary,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.statusText,
                    {
                      color: campaign.isActive
                        ? theme.colors.success
                        : theme.colors.textSecondary,
                    },
                  ]}
                >
                  {campaign.isActive ? 'Active Campaign' : 'Completed'}
                </Text>
              </View>

              {campaign.category && (
                <View style={styles.categoryBadge}>
                  <Text style={styles.categoryText}>{campaign.category}</Text>
                </View>
              )}
            </View>

            {/* Title */}
            <Text style={styles.title}>{campaign.title}</Text>
            
            {/* Short Desc */}
            {campaign.shortDescription ? (
              <Text style={styles.shortDescription}>{campaign.shortDescription}</Text>
            ) : null}

            {/* Description */}
            <Text style={styles.description}>{campaign.description}</Text>

            {/* Extra Details */}
            <View style={styles.detailsContainer}>
              {campaign.location ? (
                <View style={styles.detailRow}>
                  <Ionicons name="location" size={16} color={theme.colors.primary} />
                  <Text style={styles.detailText}>{campaign.location}</Text>
                </View>
              ) : null}
              {campaign.startDate ? (
                <View style={styles.detailRow}>
                  <Ionicons name="calendar" size={16} color={theme.colors.primary} />
                  <Text style={styles.detailText}>{campaign.startDate} {campaign.endDate ? `to ${campaign.endDate}` : ''}</Text>
                </View>
              ) : null}
              {campaign.contactNumber ? (
                <View style={styles.detailRow}>
                  <Ionicons name="call" size={16} color={theme.colors.primary} />
                  <Text style={styles.detailText}>{campaign.contactNumber}</Text>
                </View>
              ) : null}
              {campaign.externalLink ? (
                <View style={styles.detailRow}>
                  <Ionicons name="link" size={16} color={theme.colors.primary} />
                  <Text style={styles.detailText} numberOfLines={1}>{campaign.externalLink}</Text>
                </View>
              ) : null}
            </View>

            {/* Stats Row */}
            <View style={styles.statsRow}>
              <StatBadge
                icon="people"
                label="Participants"
                value={participantCount.toLocaleString()}
              />
              <StatBadge
                icon="calendar-outline"
                label="Start Date"
                value={formatShortDate(campaign.startDate, campaign.createdAt)}
              />
              <StatBadge
                icon="flag"
                label="Target"
                value={campaign.targetCount?.toLocaleString() || '0'}
              />
            </View>

            {/* Progress */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>Campaign Progress</Text>
                <Text style={styles.progressPercent}>
                  {Math.round(progress * 100)}%
                </Text>
              </View>
              <ProgressBar progress={progress} />
              <Text style={styles.progressSubtext}>
                {participantCount.toLocaleString()} of{' '}
                {campaign.targetCount?.toLocaleString() || 0} participants joined
              </Text>
            </View>

            {/* Media Gallery */}
            {campaign.images && campaign.images.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Media Gallery</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.galleryContent}
                >
                  {campaign.images.map((imgUrl, index) => (
                    <Pressable key={index} onPress={() => setSelectedImageIndex(index)}>
                      <Image
                        source={{ uri: getOptimizedCloudinaryUrl(imgUrl, 600) }}
                        style={styles.galleryItem}
                      />
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}

          </View>
          
          <View style={styles.divider} />
          <View style={styles.content}>
            <Text style={styles.commentsTitle}>Comments ({campaign.comments?.filter((c: any) => typeof c === 'object').length || 0})</Text>
            {campaign.comments && campaign.comments.filter((c: any) => typeof c === 'object').length > 0 ? (
              campaign.comments.filter((c: any) => typeof c === 'object').map((item: any, idx: number) => (
                <View key={item.id || idx}>
                  {renderComment({ item } as any)}
                </View>
              ))
            ) : (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No comments yet. Be the first to reply!</Text>
              </View>
            )}
          </View>
        </ScrollView>
        
        {/* Comment Input */}
        <View style={[styles.inputContainer, { paddingBottom: isInputFocused ? 16 : 8 }]}>

          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={styles.textInput}
              placeholder="Write a comment..."
              placeholderTextColor={theme.colors.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              onSubmitEditing={() => { Keyboard.dismiss(); handleAddComment(); }}
              blurOnSubmit={false}
              multiline={false}
              autoCapitalize="sentences"
            />
            <View style={styles.emojiGroup}>
              <TouchableOpacity onPress={() => setInputText(prev => prev + '👍')}>
                <Text style={styles.emojiSmall}>👍</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setInputText(prev => prev + '❤️')}>
                <Text style={styles.emojiSmall}>❤️</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity 
              style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
              onPress={() => { Keyboard.dismiss(); handleAddComment(); }}
              disabled={isSubmitting || !inputText.trim() || inputText.length > 500}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Ionicons name="send" size={18} color="#FFF" />
              )}
            </TouchableOpacity>
          </View>
          {inputText.length > 500 && (
            <Text style={[styles.charCount, { color: theme.colors.error }]}>
              {inputText.length}/500 (Limit exceeded)
            </Text>
          )}
        </View>
        <ActionMenu 
          visible={commentMenuVisible} 
          onClose={() => setCommentMenuVisible(false)} 
          options={commentMenuOptions}
          title="Comment Options"
        />
      </KeyboardAvoidingView>

        {/* Fixed Join Button */}
        {!isInputFocused && (
        <View style={styles.fixedBottomBar}>
          <View style={{ flex: 1 }}>
            {joined ? (
              <View style={styles.joinedContainer}>
                <Ionicons name="checkmark-circle" size={22} color="#22C55E" />
                <Text style={styles.joinedText}>✅ Joined Campaign</Text>
              </View>
            ) : (
              <Pressable
                style={({ pressed }) => [
                  styles.joinButton,
                  pressed && styles.joinButtonPressed,
                  joiningLoading && { opacity: 0.7 },
                ]}
                onPress={handleJoin}
                disabled={joiningLoading}
              >
                {joiningLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Ionicons name="hand-left" size={20} color="#fff" />
                )}
                <Text style={styles.joinButtonText}>
                  {joiningLoading ? 'Joining...' : 'Join Campaign'}
                </Text>
              </Pressable>
            )}
          </View>
          <Pressable
            style={({ pressed }) => [
              styles.shareButton,
              pressed && styles.shareButtonPressed,
            ]}
            onPress={handleShare}
          >
            <Ionicons name="share-social-outline" size={24} color={theme.colors.text} />
          </Pressable>
        </View>
        )}
      </View>

      <OptionsSheet
        visible={optionsVisible}
        onClose={() => setOptionsVisible(false)}
        title="Campaign Options"
        options={sheetOptions}
      />

      <ReportModal
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        onSubmit={async (reason, details) => {
          try {
            await submitReport({
              targetId: campaign.id,
              targetType: 'campaign',
              reason,
              details,
            });
          } catch (error) {
            console.error('Error submitting report:', error);
            showToast('Failed to submit report. Please try again.', 'error');
          }
        }}
      />
      
      <ImageViewer 
        images={(campaign.images ? campaign.images.map(img => getOptimizedCloudinaryUrl(img, 1200)) : []).filter(Boolean) as string[]}
        imageIndex={selectedImageIndex || 0}
        visible={selectedImageIndex !== null}
        onRequestClose={() => setSelectedImageIndex(null)}
      />
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  listContent: { paddingBottom: 120 },
  divider: { height: 1, backgroundColor: theme.colors.border, marginVertical: 16, marginHorizontal: theme.spacing.lg },
  commentsTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.text, marginBottom: 12, marginHorizontal: theme.spacing.lg },
  emptyContainer: { padding: 24, alignItems: 'center' },
  emptyText: { color: theme.colors.textSecondary, fontSize: 14, textAlign: 'center' },
  commentItem: { flexDirection: 'row', paddingHorizontal: theme.spacing.lg, marginBottom: 16 },
  commentAvatar: { marginRight: 12 },
  commentAvatarImg: { width: 36, height: 36, borderRadius: 18 },
  commentContent: { flex: 1 },
  commentBubble: { backgroundColor: theme.colors.surface, padding: 12, borderRadius: 12, borderTopLeftRadius: 4, borderWidth: 1, borderColor: theme.colors.border },
  commentHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  commentAuthorName: { fontWeight: 'bold', fontSize: 14, color: theme.colors.text },
  moreButton: { padding: 2 },
  commentText: { fontSize: 14, color: theme.colors.text, lineHeight: 20 },
  commentFooterRow: { flexDirection: 'row', marginTop: 4, paddingLeft: 4 },
  commentTimestamp: { fontSize: 12, color: theme.colors.textSecondary },
  inputContainer: { borderTopWidth: 1, borderTopColor: theme.colors.border, backgroundColor: theme.colors.background, paddingHorizontal: 12, paddingVertical: 8 },
  emojiGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 4,
    marginBottom: 10,
  },
  emojiSmall: {
    fontSize: 20,
  },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: theme.colors.surface, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.border, paddingLeft: 16, paddingRight: 4, paddingVertical: 4 },
  textInput: { flex: 1, minHeight: 36, maxHeight: 100, color: theme.colors.text, paddingTop: 8, paddingBottom: 8, fontSize: 15 },
  sendButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  sendButtonDisabled: { backgroundColor: theme.colors.textSecondary },
  charCount: { fontSize: 10, color: theme.colors.textSecondary, textAlign: 'right', marginTop: 4, marginRight: 8 },

  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scrollContent: {
    paddingBottom: 20,
  },

  content: {
    padding: theme.spacing.lg,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  categoryBadge: {
    backgroundColor: theme.colors.primary + '20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.borderRadius.full,
  },
  categoryText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    ...theme.typography.heading2,
    marginBottom: theme.spacing.xs,
  },
  shortDescription: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  description: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    lineHeight: 24,
    marginBottom: theme.spacing.lg,
  },
  detailsContainer: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    color: theme.colors.text,
    fontSize: 14,
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  statBadge: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  statValue: {
    ...theme.typography.heading3,
    fontSize: 20,
  },
  statLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  progressSection: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  progressTitle: {
    fontSize: 14,
    color: theme.colors.text,
    fontWeight: '600',
  },
  progressPercent: {
    fontSize: 16,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.full,
  },
  progressSubtext: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  section: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    ...theme.typography.heading3,
    marginBottom: theme.spacing.md,
  },
  galleryContent: {
    gap: theme.spacing.sm,
  },
  galleryItem: {
    width: 120,
    height: 90,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  fixedBottomBar: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 14,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
  },
  joinButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 15,
    borderRadius: theme.borderRadius.full,
    gap: 8,
    minHeight: 52,
  },
  joinButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  joinButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  shareButton: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  joinedContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.12)',
    borderRadius: theme.borderRadius.full,
    minHeight: 52,
    gap: 8,
    borderWidth: 1.5,
    borderColor: 'rgba(34, 197, 94, 0.4)',
  },
  joinedText: {
    fontSize: 16,
    color: '#22C55E',
    fontWeight: '700',
  },
}));

export default CampaignDetailScreen;
