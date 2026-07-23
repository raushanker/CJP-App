import { TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, FlatList, ListRenderItemInfo, Keyboard } from 'react-native';
import React, { useState, useCallback, useMemo } from 'react';
import {
SafeAreaView } from '../../../shared/components/SafeAreaView';
import {
useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  RefreshControl,
  Share,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';

import {
Ionicons } from '@expo/vector-icons';
import {
useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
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
import type { RootStackParamList, Event } from '../../../shared/types';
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

const EventDetailScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const route = useRoute<RouteProp<RootStackParamList, 'EventDetail'>>();
  const { eventId } = route.params as any;
  const { user } = useAuthStore();

  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showRSVPModal, setShowRSVPModal] = useState(false);
  const [joined, setJoined] = useState(false);
  const [joiningLoading, setJoiningLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [reportVisible, setReportVisible] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [commentMenuVisible, setCommentMenuVisible] = useState(false);
  const [commentMenuOptions, setCommentMenuOptions] = useState<ActionMenuItem[]>([]);
  const inputRef = React.useRef<any>(null);
  const { t } = require('../../../core/i18n').useTranslation();


  React.useEffect(() => {
    // Check if saved
    if (user && eventId) {
      const checkSaved = async () => {
        const savedDoc = await getDoc(doc(db, `users/${user.id}/savedEvents`, eventId));
        setSaved(savedDoc.exists());
      };
      checkSaved();
    }
  }, [user, eventId]);

  React.useEffect(() => {
    if (!eventId) return;
    const unsub = onSnapshot(doc(db, 'events', eventId), (docSnap) => {
      if (docSnap.exists()) {
        const docData = docSnap.data();
        if (docData.isHidden) {
          setIsNotFound(true);
        } else {
          const participants: string[] = docData.participants ?? [];
          setEvent({
            id: docSnap.id,
            title: docData.title ?? '',
            description: docData.description ?? '',
            eventType: docData.eventType ?? 'Offline',
            date: docData.date ?? '',
            time: docData.time ?? '',
            endTime: docData.endTime ?? '',
            venue: docData.venue ?? '',
            city: docData.city ?? '',
            googleMapsLink: docData.googleMapsLink ?? '',
            registrationRequired: docData.registrationRequired ?? false,
            maxParticipants: docData.maxParticipants ?? null,
            organizerName: docData.organizerName ?? '',
            contactNumber: docData.contactNumber ?? '',
            website: docData.website ?? '',
            participants,
            images: docData.images ?? docData.gallery ?? [],
            coverImage: docData.coverImage ?? docData.banner ?? '',
            createdAt: docData.createdAt instanceof Timestamp ? docData.createdAt.toDate().toISOString() : new Date().toISOString(),
            isActive: docData.isActive ?? true,
            authorId: docData.authorId,
            createdBy: docData.createdBy,
            authorName: docData.authorName,
            status: docData.status ?? 'active',
            comments: docData.comments ?? [],
          } as Event);
          // Sync joined state from Firestore participants
          if (user?.id) setJoined(participants.includes(user.id));
        }
      } else {
        setIsNotFound(true);
      }
      setLoading(false);
    });
  }, [eventId, user?.id]);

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

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleJoin = () => {
    if (!user) {
      showToast('Please login to join this event', 'error');
      return;
    }
    if (joined) {
      showToast('You have already joined this event! ✅', 'info');
      return;
    }
    setShowRSVPModal(true);
  };

  const confirmRSVP = async () => {
    if (!user || !event) return;
    setShowRSVPModal(false);
    setJoiningLoading(true);
    try {
      // Check if already in participants (prevents double increment)
      const snap = await getDoc(doc(db, 'events', event.id));
      const currentParticipants: string[] = snap.data()?.participants ?? [];
      if (currentParticipants.includes(user.id)) {
        setJoined(true);
        showToast('You have already joined this event! ✅', 'info');
        setJoiningLoading(false);
        return;
      }
      await updateDoc(doc(db, 'events', event.id), {
        participants: arrayUnion(user.id),
        attendeesCount: increment(1),
      });
      setJoined(true);
      showToast('🎉 Successfully registered for the event!', 'success');
    } catch (e) {
      showToast('Failed to join. Please try again.', 'error');
    } finally {
      setJoiningLoading(false);
    }
  };

  const handleShare = async () => {
    if (!event) return;
    const url = `https://play.google.com/store/apps/details?id=cockroachjantaparty.app`;
    await Share.share({
      message: `${event.title}\n\nJoin this event on CJP App:\n${url}`,
      url: url,
    });
  };

  const handleOptions = () => {
    if (!user) {
      showToast('Please login to continue', 'error');
      return;
    }
    setOptionsVisible(true);
  };

  const handleDeleteEvent = useCallback(async () => {
    if (!event) return;
    Alert.alert('Delete Event', 'This cannot be undone. Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            if ((event as any).cloudinaryPublicIds?.length > 0) {
              await deleteImagesFromCloudinary((event as any).cloudinaryPublicIds);
            }
            await deleteDoc(doc(db, 'events', event.id));
            navigation.goBack();
            showToast('Event deleted successfully', 'success');
          } catch (error) {
            console.error('Delete error:', error);
            showToast('Failed to delete event', 'error');
          }
        },
      },
    ]);
  }, [event, navigation]);

  const toggleSaveEvent = useCallback(async () => {
    if (!user || !event) return;
    const ref = doc(db, `users/${user.id}/savedEvents`, event.id);
    if (saved) {
      await deleteDoc(ref);
      setSaved(false);
      showToast('Removed from Saved', 'success');
    } else {
      await setDoc(ref, { savedAt: serverTimestamp() });
      setSaved(true);
      showToast('Saved to your profile', 'success');
    }
  }, [user, event, saved]);

  // Build options for the sheet based on ownership
  const sheetOptions = useMemo(() => {
    if (!event || !user) return [];
    const isOwner = user.id === event.authorId || user.id === event.createdBy;
    if (isOwner) {
      return [
        {
          label: 'Edit Event',
          icon: 'create-outline' as const,
          onPress: () => navigation.navigate('CreateEvent', { editEventId: event.id }),
        },
        {
          label: 'Share Event',
          icon: 'share-social-outline' as const,
          onPress: handleShare,
        },
        {
          label: 'Delete Event',
          icon: 'trash-outline' as const,
          destructive: true,
          onPress: handleDeleteEvent,
        },
      ];
    }
    return [
      {
        label: saved ? 'Remove from Saved' : 'Save Event',
        icon: (saved ? 'bookmark' : 'bookmark-outline') as any,
        onPress: toggleSaveEvent,
      },
      {
        label: 'Share Event',
        icon: 'share-social-outline' as const,
        onPress: handleShare,
      },
      {
        label: 'Report Event',
        icon: 'flag-outline' as const,
        destructive: true,
        onPress: () => setReportVisible(true),
      },
    ];
  }, [event, user, saved, toggleSaveEvent, handleDeleteEvent, handleShare]);

  
  const handleAddComment = async () => {
    if (!inputText.trim() || !user || !event) return;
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
      const ref = doc(db, 'events', event.id);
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

    if (isCommentAuthor || user?.id === event?.authorId || user?.id === event?.createdBy) {
      options.push({ label: 'Delete', isDestructive: true, onPress: () => {
        const deleteComment = async () => {
          if(!event) return;
          try {
            await updateDoc(doc(db, 'events', event.id), {
              comments: event.comments?.filter((c: any) => c.id !== comment.id) || []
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
    return <NotFoundView title="Event Not Found" message="This event may have been deleted or doesn't exist." />;
  }

  if (loading || !event) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <SkeletonLoader width="100%" height={260} borderRadius={0} />
        <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
          <SkeletonLoader width="80%" height={28} borderRadius={theme.borderRadius.sm} />
          <SkeletonLoader width="100%" height={60} borderRadius={theme.borderRadius.sm} />
          <SkeletonLoader width="100%" height={80} borderRadius={theme.borderRadius.lg} />
          <SkeletonLoader width="100%" height={80} borderRadius={theme.borderRadius.lg} />
        </View>
      </SafeAreaView>
    );
  }

  const eventDate = new Date(event.date);
  const dateFormatted = !isNaN(eventDate.getTime()) ? eventDate.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }) : event.date;

  const coverImageUrl = (event.coverImage?.startsWith('https://') ? event.coverImage : null)
    || (event.images?.[0]?.startsWith('https://') ? event.images[0] : null);

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header 
        title="Event Details" 
        showBack 
        onBack={() => navigation.goBack()}
        rightAction={handleOptions}
        rightIcon="ellipsis-vertical"
      />
      
      <KeyboardAvoidingView 
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
      <FlatList
        data={event.comments?.filter((c: any) => typeof c === 'object')}
        keyExtractor={item => item.id}
        renderItem={renderComment}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} colors={[theme.colors.primary]} />}
        ListHeaderComponent={
          <View>
        {/* Banner */}
        {coverImageUrl ? (
          <Image source={{ uri: getOptimizedCloudinaryUrl(coverImageUrl, 800) }} style={{ width: '100%', height: 260, resizeMode: 'cover' }} />
        ) : (
          <Image source={{ uri: 'https://res.cloudinary.com/dpz3apqug/image/upload/v1782453133/cjp_defaults/default_event_banner.jpg' }} style={{ width: '100%', height: 260, resizeMode: 'cover' }} />
        )}

        <View style={styles.content}>
          
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: event.status === 'active'
                    ? 'rgba(34, 197, 94, 0.15)'
                    : 'rgba(156, 163, 175, 0.15)',
                },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: event.status === 'active'
                      ? theme.colors.success
                      : theme.colors.textSecondary,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  {
                    color: event.status === 'active'
                      ? theme.colors.success
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {event.status === 'active' ? 'Upcoming' : event.status}
              </Text>
            </View>

            {event.eventType && (
              <View style={styles.categoryBadge}>
                <Text style={styles.categoryText}>{event.eventType}</Text>
              </View>
            )}
          </View>

          {/* Title */}
          <Text style={styles.title}>{event.title}</Text>

          {/* Description */}
          <Text style={styles.description}>{event.description}</Text>

          {/* Info Cards */}
          <View style={styles.infoCardsContainer}>
            <View style={styles.infoCard}>
              <View style={styles.infoIconWrap}>
                <Ionicons name="calendar-outline" size={22} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>Date & Time</Text>
                <Text style={styles.infoValue}>{dateFormatted}</Text>
                <Text style={styles.infoValueSub}>{event.time} {event.endTime ? ` - ${event.endTime}` : ''}</Text>
              </View>
            </View>

            <View style={styles.infoCard}>
              <View style={styles.infoIconWrap}>
                <Ionicons name={event.eventType === 'Online' ? "videocam-outline" : "location-outline"} size={22} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>Venue</Text>
                <Text style={styles.infoValue}>{event.venue}</Text>
                {event.city ? <Text style={styles.infoValueSub}>{event.city}</Text> : null}
                {event.googleMapsLink ? <Text style={[styles.infoValueSub, { color: theme.colors.primary }]}>View on Map</Text> : null}
              </View>
            </View>

            {event.organizerName || event.contactNumber || event.website ? (
              <View style={styles.infoCard}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="person-outline" size={22} color={theme.colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.infoLabel}>Organizer</Text>
                  {event.organizerName ? <Text style={styles.infoValue}>{event.organizerName}</Text> : null}
                  {event.contactNumber ? <Text style={styles.infoValueSub}>{event.contactNumber}</Text> : null}
                  {event.website ? <Text style={styles.infoValueSub}>{event.website}</Text> : null}
                </View>
              </View>
            ) : null}
          </View>

          {/* Participants */}
          <View style={styles.participantsSection}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 }}>
              <Text style={styles.sectionTitle}>
                Participants ({(event as any).attendeesCount ?? event.participants?.length ?? 0})
              </Text>
              {event.maxParticipants && (
                <Text style={styles.maxParticipantsText}>Max: {event.maxParticipants}</Text>
              )}
            </View>
            
            {event.participants && event.participants.length > 0 ? (
              <View style={styles.avatarsRow}>
                {event.participants.slice(0, 5).map((_, i) => (
                  <View
                    key={i}
                    style={[
                      styles.avatarCircle,
                      { marginLeft: i > 0 ? -10 : 0, zIndex: 5 - i },
                    ]}
                  >
                    <Text style={styles.avatarInitial}>
                      {String.fromCharCode(65 + i)}
                    </Text>
                  </View>
                ))}
                {event.participants.length > 5 && (
                  <View style={[styles.avatarCircle, { marginLeft: -10, backgroundColor: theme.colors.surface }]}>
                    <Text style={styles.avatarOverflow}>
                      +{((event as any).attendeesCount ?? event.participants?.length ?? 0) - 5}
                    </Text>
                  </View>
                )}
              </View>
            ) : (
              <Text style={{ color: theme.colors.textSecondary }}>Be the first to join!</Text>
            )}
          </View>

          {/* Gallery */}
          {event.images && event.images.length > 0 && (
            <View style={styles.gallerySection}>
              <Text style={styles.sectionTitle}>Event Gallery</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.galleryScroll}
              >
                {event.images.map((imgUrl, i) => (
                  <Pressable key={i} onPress={() => setSelectedImageIndex(i)}>
                    <Image source={{ uri: getOptimizedCloudinaryUrl(imgUrl, 600) }} style={styles.galleryItem} />
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.divider} />
            <Text style={styles.commentsTitle}>Comments ({event.comments?.filter((c: any) => typeof c === 'object').length || 0})</Text>
          </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No comments yet. Be the first to reply!</Text>
          </View>
        }
      />

        {/* Comment Input */}
        <View style={[styles.inputContainer, { paddingBottom: isInputFocused ? 16 : Math.max(insets.bottom, 16) }]}>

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

      {/* Bottom Buttons */}
      {!isInputFocused && (
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <Pressable
          style={({ pressed }) => [
            styles.joinBtn,
            (joined || joiningLoading) && styles.joinedBtn,
            pressed && !joined && { opacity: 0.85, transform: [{ scale: 0.97 }] },
          ]}
          onPress={handleJoin}
          disabled={joined || joiningLoading || (!!event.maxParticipants && (event.participants?.length || 0) >= event.maxParticipants && !joined)}
        >
          {joiningLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons
              name={joined ? 'checkmark-circle' : 'enter-outline'}
              size={20}
              color="#fff"
            />
          )}
          <Text style={styles.joinBtnText}>
            {joiningLoading ? 'Joining...' : joined ? '✅ Joined' : ((event.maxParticipants && (event.participants?.length || 0) >= event.maxParticipants) ? 'Event Full' : 'Join Event')}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            saved && styles.actionBtnActive,
            pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
          ]}
          onPress={toggleSaveEvent}
          hitSlop={8}
        >
          <Ionicons
            name={saved ? 'bookmark' : 'bookmark-outline'}
            size={24}
            color={saved ? theme.colors.primary : theme.colors.text}
          />
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
          ]}
          onPress={handleShare}
          hitSlop={8}
        >
          <Ionicons
            name="share-social-outline"
            size={24}
            color={theme.colors.text}
          />
        </Pressable>
      </View>
      )}

      {/* RSVP Modal */}
      <Modal
        visible={showRSVPModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRSVPModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconCircle}>
              <Ionicons name="calendar" size={32} color={theme.colors.primary} />
            </View>
            <Text style={styles.modalTitle}>Confirm RSVP</Text>
            <Text style={styles.modalSubtitle}>
              You are about to join "{event.title}". You will receive event updates and reminders.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancel}
                onPress={() => setShowRSVPModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalConfirm} onPress={confirmRSVP}>
                <Text style={styles.modalConfirmText}>Confirm</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <OptionsSheet
        visible={optionsVisible}
        onClose={() => setOptionsVisible(false)}
        title="Event Options"
        options={sheetOptions}
      />

      <ReportModal
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        onSubmit={async (reason, details) => {
          try {
            await submitReport({
              targetId: event.id,
              targetType: 'event',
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
        images={(event.images ? event.images.map(img => getOptimizedCloudinaryUrl(img, 1200)) : []).filter(Boolean) as string[]}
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

  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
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
    textTransform: 'capitalize',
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
    fontSize: 24,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.md,
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    lineHeight: 24,
    marginBottom: theme.spacing.lg,
  },

  // Info Cards
  infoCardsContainer: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xl,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  infoIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,107,44,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
  },
  infoValueSub: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },

  // Participants
  participantsSection: {
    marginBottom: theme.spacing.lg,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
  },
  maxParticipantsText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  avatarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: theme.colors.background,
  },
  avatarInitial: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  avatarOverflow: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },

  // Gallery
  gallerySection: {
    marginBottom: theme.spacing.lg,
  },
  galleryScroll: {
    gap: theme.spacing.sm,
  },
  galleryItem: {
    width: 120,
    height: 90,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Bottom bar
  bottomBar: {
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 14,
    paddingBottom: 20,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    flexDirection: 'row',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 8,
  },
  joinBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.full,
    paddingVertical: 15,
    gap: 8,
    minHeight: 52,
  },
  joinedBtn: {
    backgroundColor: '#22C55E',
    borderWidth: 1.5,
    borderColor: 'rgba(34, 197, 94, 0.4)',
  },
  joinBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.3,
  },
  actionBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary + '1A',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  modalCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  modalIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,107,44,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  modalSubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: theme.spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    width: '100%',
  },
  modalCancel: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  modalConfirm: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primary,
  },
  modalConfirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.text,
  },
}));

export default EventDetailScreen;
