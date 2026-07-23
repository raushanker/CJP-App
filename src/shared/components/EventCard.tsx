import React, { useState, memo } from 'react';
import { View, Text, StyleSheet, Pressable, Share, Image, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../core/theme';
import { Event } from '../types';

/** Lazy-loading banner image with spinner placeholder */
const LazyBannerImage: React.FC<{ uri: string; fallbackUri: string }> = ({ uri, fallbackUri }) => {
  const theme = useAppTheme();
  const [loaded, setLoaded] = useState(false);
  const isValid = uri && uri.startsWith('https://');
  return (
    <View style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primary + '15' }}>
      {!loaded && <ActivityIndicator size="small" color={theme.colors.primary} style={{ position: 'absolute', zIndex: 1 }} />}
      <Image
        source={{ uri: isValid ? uri : fallbackUri }}
        style={{ width: '100%', height: '100%', resizeMode: 'cover', opacity: loaded ? 1 : 0 }}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </View>
  );
};
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { useTranslation } from '../../core/i18n';
import { ReportModal } from './ReportModal';
import { ActionMenu, ActionMenuItem } from './ActionMenu';
import { db } from '../../core/firebase';
import { doc, deleteDoc, collection, serverTimestamp } from 'firebase/firestore';
import { submitReport } from '../../core/reportService';
import { showToast } from './Toast';
import { getOptimizedCloudinaryUrl } from '../../core/imageOptimizer';
import { Platform } from 'react-native';
import { ShareToChatModal } from './ShareToChatModal';

export interface EventCardProps {
  event: Event;
  horizontal?: boolean;
  onDelete?: (id: string) => void;
}

export const EventCard = memo(({ event, horizontal = false, onDelete }: EventCardProps) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  const user = useAuthStore((state: any) => state.user);
  const isAuthenticated = useAuthStore((state: any) => state.isAuthenticated);
  const currentUserId = user?.id;
  const { t } = useTranslation();
  const [reportVisible, setReportVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [chatShareVisible, setChatShareVisible] = useState(false);

  const handlePress = () => {
    navigation.navigate('EventDetail', { eventId: event.id });
  };

  const handleShare = async () => {
    const url = `https://play.google.com/store/apps/details?id=cockroachjantaparty.app`;
    await Share.share({
      message: `${event.title}\n\nJoin this event on the CJP App:\n${url}`,
      url: url,
    });
  };

  const handleOptionsPress = () => {
    setMenuVisible(true);
  };

  const handleDeleteEvent = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(t('Are you sure you want to delete this event?'));
      if (confirmed) {
        deleteDoc(doc(db, 'events', event.id))
          .then(() => {
            showToast('Event successfully deleted', 'success');
            onDelete?.(event.id);
          })
          .catch(() => showToast('Could not delete event', 'error'));
      }
    } else {
      Alert.alert(t('Delete Event'), t('Are you sure you want to delete this event?'), [
        { text: t('Cancel'), style: 'cancel' },
        { 
          text: t('Delete'), 
          style: 'destructive', 
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'events', event.id));
              showToast('Event successfully deleted', 'success');
              onDelete?.(event.id);
            } catch (e) {
              showToast('Could not delete event', 'error');
            }
          }
        }
      ]);
    }
  };

  const isSaved = user?.savedItems?.some((i: any) => i.id === event.id);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      showToast('Please login 1st', 'error');
      return;
    }
    const { toggleSavedItem } = useAuthStore.getState();
    await toggleSavedItem({
      id: event.id,
      type: 'event',
      title: event.title,
      imageUrl: event.coverImage || event.images?.[0] || '',
      savedAt: new Date().toISOString(),
      authorName: event.authorName || 'Unknown',
    });
    showToast(isSaved ? t('Removed from Saved') : t('Saved'), 'success');
  };

  const getMenuOptions = (): ActionMenuItem[] => {
    const options: ActionMenuItem[] = [];
    const isAdmin = user?.isAdmin;

    if (currentUserId === event.authorId) {
      options.push({ label: t('Edit'), onPress: () => navigation.navigate('CreateEvent', { editEventId: event.id }) });
      options.push({ label: t('Delete'), isDestructive: true, onPress: handleDeleteEvent });
    } else {
      options.push({ label: isSaved ? t('Unsave') : t('Save'), onPress: handleToggleSave });
      options.push({ label: t('Report'), isDestructive: true, onPress: () => setReportVisible(true) });
      if (isAdmin) {
        options.push({ label: t('Delete (Admin)'), isDestructive: true, onPress: handleDeleteEvent });
      }
    }
    return options;
  };

  // Safe parsing for date, or split from a string if it's stored differently
  const eventDate = new Date(event.date);
  const day = !isNaN(eventDate.getTime()) ? eventDate.getDate().toString() : '00';
  const month = !isNaN(eventDate.getTime()) ? eventDate.toLocaleString('default', { month: 'short' }).toUpperCase() : 'MON';

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        horizontal && styles.horizontalCard,
        pressed && styles.cardPressed,
      ]}
      onPress={handlePress}
      collapsable={false}
    >
      <View style={styles.banner}>
        <LazyBannerImage
          uri={getOptimizedCloudinaryUrl(event.coverImage || event.images?.[0] || '', 600) || ''}
          fallbackUri="https://res.cloudinary.com/dpz3apqug/image/upload/v1782453133/cjp_defaults/default_event_banner.jpg"
        />
        <View style={styles.dateBadge}>
          <Text style={styles.dateDay}>{day}</Text>
          <Text style={styles.dateMonth}>{month}</Text>
        </View>
      </View>
      
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>{event.title}</Text>
        
        <View style={styles.metaRow}>
          <Ionicons name={event.eventType === 'Online' ? "videocam-outline" : "location-outline"} size={14} color={theme.colors.textSecondary} />
          <Text style={styles.metaText} numberOfLines={1}>{event.venue || event.location}</Text>
        </View>

        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={14} color={theme.colors.textSecondary} />
          <Text style={styles.metaText}>{event.time}</Text>
        </View>

        <View style={styles.footer}>
          <View style={styles.participants}>
            <Ionicons name="people-outline" size={14} color={theme.colors.textSecondary} />
            <Text style={styles.participantsText}>
              {((event as any).attendeesCount ?? event.participants?.length ?? 0).toLocaleString()} attending
            </Text>
          </View>
          <View style={{flexDirection: 'row', gap: 16, alignItems: 'center'}}>
            <Pressable onPress={() => navigation.navigate('EventDetail', { eventId: event.id })} style={styles.shareBtn}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                <Ionicons name="chatbubble-outline" size={16} color={theme.colors.textSecondary} />
                <Text style={{fontSize: 12, color: theme.colors.textSecondary}}>
                  {event.comments?.length || 0}
                </Text>
              </View>
            </Pressable>
            <Pressable onPress={() => setChatShareVisible(true)} style={styles.shareBtn}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                <Ionicons name="chatbubbles-outline" size={16} color={theme.colors.textSecondary} />
                <Text style={{fontSize: 12, color: theme.colors.textSecondary}}>Chat</Text>
              </View>
            </Pressable>
            <Pressable onPress={handleShare} style={styles.shareBtn}>
              <Ionicons name="share-social-outline" size={16} color={theme.colors.textSecondary} />
            </Pressable>
            {isAuthenticated && (
              <Pressable onPress={handleOptionsPress} style={styles.shareBtn}>
                <Ionicons name="ellipsis-horizontal" size={16} color={theme.colors.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>
      </View>
      <ActionMenu 
        visible={menuVisible} 
        onClose={() => setMenuVisible(false)} 
        options={getMenuOptions()} 
        title={t('Options')}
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
      
      <ShareToChatModal
        visible={chatShareVisible}
        onClose={() => setChatShareVisible(false)}
        cardId={event.id}
        cardType="event"
        title={event.title}
        imageUrl={event.coverImage || event.images?.[0] ? getOptimizedCloudinaryUrl(event.coverImage || event.images?.[0] || '', 400) : undefined}
        authorName={event.authorName || 'Event'}
      />
    </Pressable>
  );
});

const useStyles = makeStyles((theme) => StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
  },
  horizontalCard: {
    width: 240,
    marginRight: theme.spacing.md,
    marginBottom: 0,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  banner: {
    height: 110,
    backgroundColor: theme.colors.border,
  },
  dateBadge: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: theme.borderRadius.sm,
    paddingVertical: 4,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  dateDay: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  dateMonth: {
    fontSize: 10,
    color: theme.colors.primary,
    fontWeight: 'bold',
  },
  body: {
    padding: theme.spacing.md,
  },
  title: {
    fontSize: 15,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    lineHeight: 21,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 4,
  },
  metaText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.sm,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  participants: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  participantsText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  shareBtn: {
    padding: 4,
  },
}));

export default EventCard;
