import React, {  useState, useCallback } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { SkeletonLoader } from '../../../shared/components/SkeletonLoader';
import { EventCard, AppHeader } from '../../../shared/components';
import type { Event } from '../../../shared/types';
import { db } from '../../../core/firebase';
import { collection, query, orderBy, Timestamp, getDocs, limit, startAfter, deleteDoc, doc } from 'firebase/firestore';
import { useTranslation } from '../../../core/i18n';
import { useAuthStore } from '../../../store/useAuthStore';
import { showToast } from '../../../shared/components/Toast';

// ─── Mock Data ───────────────────────────────────────────────────────────────

const MOCK_EVENTS: Event[] = [
  {
    id: '1',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'CJP National Youth Convention 2025',
    description: 'Join us for the biggest youth convention of the year.',
    banner: '',
    date: '2025-08-15',
    time: '10:00 AM - 5:00 PM',
    location: 'Patna, Bihar',
    participants: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7'],
    savedBy: ['u1'],
    gallery: [],
    createdAt: '2025-06-01',
    isActive: true,
  },
  {
    id: '2',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'Social Media Campaign Workshop',
    description: 'Learn how to run effective social media campaigns.',
    banner: '',
    date: '2025-07-20',
    time: '2:00 PM - 6:00 PM',
    location: 'New Delhi',
    participants: ['u1', 'u2', 'u3'],
    savedBy: [],
    gallery: [],
    createdAt: '2025-06-05',
    isActive: true,
  },
  {
    id: '3',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'Clean India Drive — Bihar Chapter',
    description: 'Community clean-up drive across Bihar districts.',
    banner: '',
    date: '2025-09-01',
    time: '7:00 AM - 12:00 PM',
    location: 'Multiple Locations, Bihar',
    participants: ['u1', 'u2', 'u3', 'u4', 'u5'],
    savedBy: ['u1', 'u2'],
    gallery: [],
    createdAt: '2025-06-10',
    isActive: true,
  },
  {
    id: '4',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'Leadership Talk: Building Grassroots Networks',
    description: 'A talk by senior leaders on grassroots organizing.',
    banner: '',
    date: '2025-04-10',
    time: '4:00 PM - 6:00 PM',
    location: 'Mumbai, Maharashtra',
    participants: ['u1', 'u2'],
    savedBy: [],
    gallery: [],
    createdAt: '2025-03-15',
    isActive: false,
  },
  {
    id: '5',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'CJP Founders\' Meet',
    description: 'Annual meeting of founding members.',
    banner: '',
    date: '2025-03-01',
    time: '11:00 AM - 3:00 PM',
    location: 'Lucknow, Uttar Pradesh',
    participants: ['u1', 'u2', 'u3', 'u4'],
    savedBy: ['u1'],
    gallery: [],
    createdAt: '2025-02-10',
    isActive: false,
  },
] as any;

type TabKey = 'upcoming' | 'past';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
];



// ─── Main Screen ─────────────────────────────────────────────────────────────

const EventsScreen: React.FC<{ route?: any }> = ({ route }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { isAuthenticated } = useAuthStore();
  const { t } = useTranslation();

  const navigation = useNavigation<any>();
  const [activeTab, setActiveTab] = useState<TabKey>('upcoming');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);

  const filteredEvents = events.filter((e) => {
    if (activeTab === 'upcoming') return e.isActive;
    if (activeTab === 'past') return !e.isActive;
    return true;
  });

  const [lastDoc, setLastDoc] = useState<any>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const flatListRef = React.useRef<FlatList>(null);

  const fetchEvents = async (isLoadMore = false) => {
    if (isLoadMore && !hasMore) return;
    
    if (isLoadMore) {
      setIsLoadingMore(true);
    } else {
      if (events.length === 0) setLoading(true);
    }

    try {
      const pageSize = 10;
      let q = query(collection(db, 'events'), orderBy('createdAt', 'desc'), limit(pageSize));
      if (isLoadMore && lastDoc) {
        q = query(collection(db, 'events'), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(pageSize));
      }

      const processDocs = (docs: any[]) => {
        return docs
          .filter((doc) => !doc.data().isHidden) // hide auto-moderated content
          .map((doc) => {
          const docData = doc.data();
          // Support both old field names (banner/gallery) and new (coverImage/images)
          const coverImage = docData.coverImage || docData.banner || '';
          const images = docData.images || docData.gallery || [];
          return {
            id: doc.id,
            title: docData.title ?? '',
            description: docData.description ?? '',
            coverImage,
            images,
            banner: coverImage, // keep compat
            date: docData.date ?? '',
            time: docData.time ?? '',
            endTime: docData.endTime ?? '',
            venue: docData.venue ?? docData.location ?? '',
            city: docData.city ?? '',
            location: docData.location ?? '',
            eventType: docData.eventType ?? 'Offline',
            participants: docData.participants ?? [],
            savedBy: docData.savedBy ?? [],
            gallery: images,
            authorId: docData.authorId ?? '',
            authorName: docData.authorName ?? '',
            status: docData.status ?? 'active',
            comments: docData.comments ?? [],
            createdAt: docData.createdAt instanceof Timestamp ? docData.createdAt.toDate().toISOString() : new Date().toISOString(),
            isActive: docData.isActive ?? true,
          } as unknown as Event;
        });
      };

      try {
        const snapshot = await getDocs(q);
        const newEvents = processDocs(snapshot.docs);
        if (isLoadMore) {
          setEvents(prev => [...prev, ...newEvents]);
        } else {
          setEvents(newEvents);
        }
        setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
        setHasMore(newEvents.length === pageSize);
      } catch (indexErr) {
        console.warn('Index not available, using fallback query:', indexErr);
        let fallbackQ = query(collection(db, 'events'), limit(pageSize));
        if (isLoadMore && lastDoc) {
          fallbackQ = query(collection(db, 'events'), startAfter(lastDoc), limit(pageSize));
        }
        const snapshot = await getDocs(fallbackQ);
        const newEvents = processDocs(snapshot.docs);
        if (isLoadMore) {
          setEvents(prev => [...prev, ...newEvents]);
        } else {
          setEvents(newEvents);
        }
        setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
        setHasMore(newEvents.length === pageSize);
      }
    } catch (err) {
      console.error('Error fetching events:', err);
    } finally {
      setLoading(false);
      setIsLoadingMore(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchEvents(false);
    }, [])
  );

  React.useEffect(() => {
    if (route?.params?.refreshFeed) {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
      fetchEvents(false);
      navigation.setParams({ refreshFeed: undefined });
    }
  }, [route?.params?.refreshFeed]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchEvents(false).finally(() => setRefreshing(false));
  }, []);

  const handleDeleteEvent = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'events', id));
      setEvents(prev => prev.filter(event => event.id !== id));
      showToast('Event successfully deleted', 'success');
    } catch (error) {
      showToast('Failed to delete event', 'error');
    }
  };

  const handleEventPress = (eventId: string) => {
    navigation.navigate('EventDetail', { eventId });
  };

  const insets = require('react-native-safe-area-context').useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.container} edges={[]}>
      <AppHeader title={t('Events')} />
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>

      {/* Tab Selector */}
      <View style={styles.tabBar}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[styles.tab, isActive && styles.tabActive]}
            >
              <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
                {t(tab.label)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ height: 8 }} />

      {/* Content */}
      {loading ? (
        <View style={styles.skeletonList}>
          {/* Skeletons here... */}
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={filteredEvents}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable onPress={() => handleEventPress(item.id)}>
              <EventCard event={item} onDelete={handleDeleteEvent} />
            </Pressable>
          )}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="calendar-outline" size={48} color={theme.colors.textSecondary} />
              <Text style={styles.emptyTitle}>{t('No Events')}</Text>
              <Text style={styles.emptySubtitle}>
                {t('No events to show right now.')}
              </Text>
            </View>
          }
          ListFooterComponent={
            hasMore ? (
              <Pressable
                style={styles.loadMoreBtn}
                onPress={() => fetchEvents(true)}
                disabled={isLoadingMore}
              >
                <Text style={styles.loadMoreText}>
                  {isLoadingMore ? t('Loading...') : t('Load More')}
                </Text>
              </Pressable>
            ) : null
          }
        />
      )}

      {/* FAB */}
      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => {
          if (isAuthenticated) {
            navigation.navigate('CreateEvent' as never);
          } else {
            navigation.navigate('Auth' as never);
          }
        }}
      >
        <Ionicons name="add" size={32} color="#FFFFFF" />
      </Pressable>
      </View>
    </SafeAreaView>
  );
};


const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },

  // Tabs
  tabBar: {
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.lg,
    marginVertical: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  tab: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  tabActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },

  // Card
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
    ...theme.shadows.card,
  },
  bannerPlaceholder: {
    height: 180,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBadge: {
    position: 'absolute',
    top: theme.spacing.sm,
    left: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    alignItems: 'center',
    minWidth: 44,
  },
  dateBadgeDay: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  dateBadgeMonth: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.text,
    letterSpacing: 0.5,
  },
  cardBody: {
    padding: theme.spacing.md,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  infoText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    flex: 1,
  },
  participantsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  participantsText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },

  // List
  listContent: {
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xxl,
  },
  skeletonList: {
    paddingTop: theme.spacing.sm,
  },

  // Empty
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    gap: theme.spacing.sm,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
  },
  emptySubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },

  // FAB
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.cardLarge,
  },
  fabPressed: {
    backgroundColor: theme.colors.accent,
    transform: [{ scale: 0.92 }],
  },
  loadMoreBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    marginVertical: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  loadMoreText: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.primary,
  },
}));

export default EventsScreen;

// ─── Styles ──────────────────────────────────────────────────────────────────

