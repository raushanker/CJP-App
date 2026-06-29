import React, {  useCallback, useEffect, useState } from 'react';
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
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { makeStyles, useAppTheme } from '../../../core/theme';
import { TabSelector } from '../../../shared/components/TabSelector';
import { SkeletonLoader } from '../../../shared/components/SkeletonLoader';
import { AppHeader, CampaignCard } from '../../../shared/components';
import type { Campaign, RootStackParamList } from '../../../shared/types';
import { db } from '../../../core/firebase';
import { collection, query, orderBy, Timestamp, getDocs, limit, startAfter, deleteDoc, doc } from 'firebase/firestore';
import { useTranslation } from '../../../core/i18n';
import { useAuthStore } from '../../../store/useAuthStore';
import { showToast } from '../../../shared/components/Toast';

// ─── Mock Data ───────────────────────────────────────────────────────────────

const MOCK_CAMPAIGNS: Campaign[] = [
  {
    id: '1',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'Clean India Drive 2026',
    description:
      'Join us for a massive nationwide cleanliness campaign aimed at making our cities, villages, and public spaces pristine. Together we can build a cleaner tomorrow.',
    banner: '',
    objectives: [
      'Clean 500 public areas',
      'Plant 10,000 trees',
      'Reduce plastic usage by 50%',
    ],
    participants: ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8'],
    targetCount: 1000,
    media: [],
    createdAt: '2026-06-01T00:00:00Z',
    isActive: true,
  },
  {
    id: '2',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'Digital Literacy Mission',
    description:
      'Empowering rural communities with essential digital skills. Free workshops across 200 districts covering internet basics, digital payments, and online safety.',
    banner: '',
    objectives: ['Train 50,000 citizens', 'Cover 200 districts'],
    participants: ['u1', 'u2', 'u3', 'u4', 'u5'],
    targetCount: 500,
    media: [],
    createdAt: '2026-05-15T00:00:00Z',
    isActive: true,
  },
  {
    id: '3',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'Youth Employment Initiative',
    description:
      'Connecting young graduates with skill development programs and job opportunities through our nationwide placement network.',
    banner: '',
    objectives: [
      'Partner with 100 companies',
      'Create 25,000 job placements',
      'Free skill workshops',
    ],
    participants: ['u1', 'u2', 'u3'],
    targetCount: 2000,
    media: [],
    createdAt: '2026-04-20T00:00:00Z',
    isActive: true,
  },
  {
    id: '4',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'Water Conservation Campaign',
    description:
      'Implementing rainwater harvesting and water conservation techniques across drought-prone areas to ensure water security for future generations.',
    banner: '',
    objectives: ['Install 5,000 harvesting units', 'Save 1B liters of water'],
    participants: Array.from({ length: 450 }, (_, i) => `u${i}`),
    targetCount: 500,
    media: [],
    createdAt: '2026-01-10T00:00:00Z',
    isActive: false,
  },
  {
    id: '5',
    authorId: 'u1',
    authorName: 'CJP Official',
    title: 'Women Safety Awareness',
    description:
      'A comprehensive campaign focused on women safety education, self-defense training camps, and setting up emergency helpline centers across major cities.',
    banner: '',
    objectives: [
      'Self-defense camps in 50 cities',
      'Launch emergency helpline',
      'Awareness in 1000 schools',
    ],
    participants: Array.from({ length: 320 }, (_, i) => `u${i}`),
    targetCount: 400,
    media: [],
    createdAt: '2025-11-01T00:00:00Z',
    isActive: false,
  },
] as any;

// ─── Types ───────────────────────────────────────────────────────────────────

type NavProp = NativeStackNavigationProp<RootStackParamList>;
type TabKey = 'All' | 'Active' | 'Completed';
const TABS: TabKey[] = ['All', 'Active', 'Completed'];

// ─── Skeleton ────────────────────────────────────────────────────────────────

const CampaignCardSkeleton: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  return (
  <View style={styles.card}>
    <SkeletonLoader width="100%" height={160} borderRadius={theme.borderRadius.md} />
    <View style={styles.cardContent}>
      <SkeletonLoader
        width="75%"
        height={20}
        borderRadius={theme.borderRadius.sm}
        style={{ marginBottom: theme.spacing.sm }}
      />
      <SkeletonLoader
        width="100%"
        height={14}
        borderRadius={theme.borderRadius.sm}
        style={{ marginBottom: theme.spacing.xs }}
      />
      <SkeletonLoader
        width="60%"
        height={14}
        borderRadius={theme.borderRadius.sm}
        style={{ marginBottom: theme.spacing.md }}
      />
      <View style={styles.cardFooter}>
        <SkeletonLoader width={100} height={14} borderRadius={theme.borderRadius.sm} />
        <SkeletonLoader width={80} height={8} borderRadius={theme.borderRadius.full} />
      </View>
    </View>
  </View>
  );
};

const SkeletonList: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  return (
  <View style={styles.skeletonContainer}>
    {[1, 2, 3].map((i) => (
      <CampaignCardSkeleton key={i} />
    ))}
  </View>
  );
};

// ─── Progress Bar ────────────────────────────────────────────────────────────

const ProgressBar: React.FC<{ progress: number }> = ({ progress }) => {
  const theme = useAppTheme();
  const styles = useStyles();

  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  return (
    <View style={styles.progressTrack}>
      <View
        style={[
          styles.progressFill,
          { width: `${clampedProgress * 100}%` },
        ]}
      />
    </View>
  );
};



// ─── Main Screen ─────────────────────────────────────────────────────────────

export const CampaignsScreen: React.FC<{ route?: any }> = ({ route }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { isAuthenticated } = useAuthStore();
  const { t } = useTranslation();

  const navigation = useNavigation<NavProp>();
  const [activeTab, setActiveTab] = useState<TabKey>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const [lastDoc, setLastDoc] = useState<any>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const flatListRef = React.useRef<FlatList>(null);

  const fetchCampaigns = async (isLoadMore = false) => {
    if (isLoadMore && !hasMore) return;
    
    if (isLoadMore) {
      setIsLoadingMore(true);
    } else {
      if (campaigns.length === 0) setLoading(true);
    }

    try {
      const pageSize = 10;
      let q = query(collection(db, 'campaigns'), orderBy('createdAt', 'desc'), limit(pageSize));
      if (isLoadMore && lastDoc) {
        q = query(collection(db, 'campaigns'), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(pageSize));
      }

      const processDocs = (docs: any[]) => {
        return docs
          .filter((doc) => !doc.data().isHidden) // hide auto-moderated content
          .map((doc) => {
          const docData = doc.data();
          // Support both old field names (banner/media) and new (coverImage/images)
          const coverImage = docData.coverImage || docData.banner || '';
          const images = docData.images || docData.media || [];
          return {
            id: doc.id,
            title: docData.title ?? '',
            shortDescription: docData.shortDescription ?? docData.description ?? '',
            description: docData.description ?? '',
            coverImage,
            images,
            banner: coverImage, // keep compat
            objectives: docData.objectives ?? [],
            participants: docData.participants ?? [],
            participantsCount: docData.participantsCount ?? docData.participants?.length ?? 0,
            targetCount: docData.targetCount ?? 0,
            media: images,
            authorId: docData.authorId ?? '',
            authorName: docData.authorName ?? '',
            category: docData.category ?? '',
            comments: docData.comments ?? [],
            createdAt: docData.createdAt instanceof Timestamp ? docData.createdAt.toDate().toISOString() : new Date().toISOString(),
            isActive: docData.isActive ?? true,
          } as unknown as Campaign;
        });
      };

      try {
        const snapshot = await getDocs(q);
        const newCampaigns = processDocs(snapshot.docs);
        if (isLoadMore) {
          setCampaigns(prev => [...prev, ...newCampaigns]);
        } else {
          setCampaigns(newCampaigns);
        }
        setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
        setHasMore(newCampaigns.length === pageSize);
      } catch (indexErr) {
        console.warn('Index not available, using fallback query:', indexErr);
        let fallbackQ = query(collection(db, 'campaigns'), limit(pageSize));
        if (isLoadMore && lastDoc) {
          fallbackQ = query(collection(db, 'campaigns'), startAfter(lastDoc), limit(pageSize));
        }
        const snapshot = await getDocs(fallbackQ);
        const newCampaigns = processDocs(snapshot.docs);
        if (isLoadMore) {
          setCampaigns(prev => [...prev, ...newCampaigns]);
        } else {
          setCampaigns(newCampaigns);
        }
        setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
        setHasMore(newCampaigns.length === pageSize);
      }
    } catch (err) {
      console.error('Error fetching campaigns:', err);
    } finally {
      setLoading(false);
      setIsLoadingMore(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchCampaigns(false);
    }, [])
  );

  useEffect(() => {
    if (route?.params?.refreshFeed) {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
      fetchCampaigns(false);
      navigation.setParams({ refreshFeed: undefined });
    }
  }, [route?.params?.refreshFeed]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCampaigns(false).finally(() => setRefreshing(false));
  }, []);

  const handleDeleteCampaign = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'campaigns', id));
      setCampaigns(prev => prev.filter(campaign => campaign.id !== id));
      showToast('Campaign successfully deleted', 'success');
    } catch (error) {
      showToast('Failed to delete campaign', 'error');
    }
  };

  const filteredCampaigns = campaigns.filter((c) => {
    if (activeTab === 'Active') return c.isActive;
    if (activeTab === 'Completed') return !c.isActive;
    return true;
  });

  const handleCampaignPress = useCallback(
    (campaignId: string) => {
      navigation.navigate('CampaignDetail', { campaignId });
    },
    [navigation],
  );

  const renderItem = useCallback(
    ({ item }: { item: Campaign }) => (
      <Pressable onPress={() => handleCampaignPress(item.id)}>
        <CampaignCard campaign={item} onDelete={handleDeleteCampaign} />
      </Pressable>
    ),
    [handleCampaignPress],
  );

  const keyExtractor = useCallback((item: Campaign) => item.id, []);

  const insets = require('react-native-safe-area-context').useSafeAreaInsets();

  return (
    <SafeAreaView style={styles.safeArea} edges={[]}>
      <AppHeader title={t('Campaigns')} />
      <View style={styles.container}>

        {/* Tab Selector */}
        <TabSelector
          tabs={TABS}
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab as TabKey)}
          style={{ marginTop: theme.spacing.md, marginBottom: theme.spacing.lg }}
        />

        {/* Content */}
        {loading ? (
          <SkeletonList />
        ) : (
          <FlatList
            ref={flatListRef}
            data={filteredCampaigns}
            renderItem={renderItem}
            keyExtractor={keyExtractor}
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
                <Ionicons
                  name="megaphone-outline"
                  size={56}
                  color={theme.colors.textSecondary}
                />
                <Text style={styles.emptyTitle}>{t('No campaigns found')}</Text>
                <Text style={styles.emptySubtitle}>
                  {t('Check back later for new campaigns')}
                </Text>
              </View>
            }
            ListFooterComponent={
              hasMore ? (
                <Pressable
                  style={styles.loadMoreBtn}
                  onPress={() => fetchCampaigns(true)}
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
              navigation.navigate('CreateCampaign' as any);
            } else {
              navigation.navigate('Auth' as any);
            }
          }}
        >
          <Ionicons name="add" size={32} color="#FFFFFF" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

// ─── Styles ──────────────────────────────────────────────────────────────────




const useStyles = makeStyles((theme) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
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
  skeletonContainer: {
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.md,
    paddingTop: theme.spacing.sm,
  },
  listContent: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: 100,
    gap: theme.spacing.md,
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    ...theme.shadows.card,
  },
  cardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.985 }],
  },
  bannerPlaceholder: {
    height: 160,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: {
    padding: theme.spacing.md,
  },
  statusRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing.sm,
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
  cardTitle: {
    ...theme.typography.heading3,
    marginBottom: theme.spacing.xs,
  },
  cardDescription: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    lineHeight: 20,
    marginBottom: theme.spacing.md,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  participantsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  participantsText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  progressLabel: {
    fontSize: 12,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  progressTrack: {
    width: 80,
    height: 6,
    backgroundColor: theme.colors.border,
    borderRadius: theme.borderRadius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.borderRadius.full,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.xxl * 2,
    gap: theme.spacing.sm,
  },
  emptyTitle: {
    ...theme.typography.heading3,
    marginTop: theme.spacing.md,
  },
  emptySubtitle: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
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

export default CampaignsScreen;
