import React, { useState, useCallback, useEffect } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Image,
  ActivityIndicator,
  Modal,
  Pressable,
  FlatList,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';
import { BANNER_AD_UNIT_ID } from '../../../core/admob';
import { PostCard, AppHeader } from '../../../shared/components';
import { Post } from '../../../shared/types';
import { useAuthStore } from '../../../store/useAuthStore';
import { useNotificationStore } from '../../../store/useNotificationStore';
import { usePreferencesStore } from '../../../store/usePreferencesStore';
import { useTranslation } from '../../../core/i18n';
import { db } from '../../../core/firebase';
import { collection, query, orderBy, limit, getDocs, startAfter, Timestamp } from 'firebase/firestore';
import { showToast } from '../../../shared/components/Toast';

const { width } = Dimensions.get('window');



const VOLUNTEER_CATEGORIES = [
  { label: 'Digital Warrior', icon: 'flash' as const, color: '#FF6B2C' },
  { label: 'Content Creator', icon: 'brush' as const, color: '#8B5CF6' },
  { label: 'Influencer', icon: 'trending-up' as const, color: '#EC4899' },
  { label: 'Web Developer', icon: 'code-slash' as const, color: '#3B82F6' },
  { label: 'Local Coordinator', icon: 'location' as const, color: '#22C55E' },
  { label: 'Event Volunteer', icon: 'people' as const, color: '#F59E0B' },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

const SectionHeader: React.FC<{ title: string; onSeeAll?: () => void }> = ({ title, onSeeAll }) => {
  const styles = useStyles();
  return (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {onSeeAll && (
      <TouchableOpacity onPress={onSeeAll}>
        <Text style={styles.seeAll}>See All</Text>
      </TouchableOpacity>
    )}
  </View>
  );
};

// ─── Main Screen ─────────────────────────────────────────────────────────────

const HomeScreen: React.FC<{ route?: any }> = ({ route }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  const { isAuthenticated } = useAuthStore();
  const { showChatBubble } = usePreferencesStore();

  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [lastDoc, setLastDoc] = useState<any>(null);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [firestorePosts, setFirestorePosts] = useState<Post[]>([]);
  const flatListRef = React.useRef<FlatList>(null);

  const fetchPosts = async (isLoadMore = false) => {
    if (isLoadMore && (!hasMore || isLoadingMore)) return;
    
    if (isLoadMore) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
    }

    try {
      const pageSize = 10;
      let q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(pageSize));
      
      if (isLoadMore && lastDoc) {
        q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(pageSize));
      }

      const snapshot = await getDocs(q);
      
      const posts: Post[] = snapshot.docs
        .filter((doc) => !doc.data().isHidden) // hide auto-moderated content
        .map((doc) => {
        const data = doc.data();
        let createdAtStr: string;
        if (data.createdAt instanceof Timestamp) {
          createdAtStr = data.createdAt.toDate().toISOString();
        } else if (data.createdAt) {
          createdAtStr = String(data.createdAt);
        } else {
          createdAtStr = new Date().toISOString();
        }
        return {
          id: doc.id,
          authorId: data.authorId ?? '',
          authorName: data.authorName ?? 'Anonymous',
          authorPhoto: data.authorPhoto ?? '',
          content: data.content ?? '',
          type: data.type ?? 'text',
          images: data.images ?? [],
          likes: data.likes ?? [],
          comments: data.comments ?? [],
          createdAt: createdAtStr,
          ...(data.videoLink ? { videoLink: data.videoLink } : {}),
          ...(data.poll ? { poll: data.poll } : {}),
        } as Post;
      });

      if (isLoadMore) {
        setFirestorePosts(prev => [...prev, ...posts]);
      } else {
        setFirestorePosts(posts);
      }
      setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
      setHasMore(posts.length === pageSize);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPosts(false);
  }, []);

  useEffect(() => {
    if (route?.params?.refreshFeed) {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
      fetchPosts(false);
      navigation.setParams({ refreshFeed: undefined });
    }
  }, [route?.params?.refreshFeed]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPosts(false);
  }, []);

  const handleDeletePost = (postId: string) => {
    // PostCard already deletes it from the database.
    // Just remove it from the local feed.
    setFirestorePosts(prev => prev.filter(p => p.id !== postId));
  };

  const toggleLike = (postId: string) => {
    setLikedPosts(prev => {
      const next = new Set(prev);
      next.has(postId) ? next.delete(postId) : next.add(postId);
      return next;
    });
  };

  const feedPosts = React.useMemo(() => {
    const mixed: any[] = [];
    for (let i = 0; i < firestorePosts.length; i++) {
      mixed.push(firestorePosts[i]);
      // Insert a large banner ad after every 10 posts
      if ((i + 1) % 10 === 0) {
        mixed.push({ id: `ad-${firestorePosts[i].id}`, isAd: true });
      }
    }
    return mixed;
  }, [firestorePosts]);

  const renderFooter = () => {
    if (!isLoadingMore) return <View style={{ height: 40 }} />;
    return (
      <View style={{ paddingVertical: 20, alignItems: 'center' }}>
        <ActivityIndicator size="small" color={theme.colors.primary} />
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      {/* Header */}
      <AppHeader showSearchAndNotif={true} />

      {isLoading && !refreshing ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={{ color: theme.colors.textSecondary, marginTop: 12, fontSize: 14 }}>Loading feed…</Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={feedPosts}
          keyExtractor={item => item.id}
          renderItem={({ item }) => {
            if (item.isAd) {
              return (
                <View style={{ marginHorizontal: 16, marginBottom: 12, alignItems: 'center', backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md, overflow: 'hidden', borderWidth: 1, borderColor: theme.colors.border }}>
                  <BannerAd 
                    unitId={BANNER_AD_UNIT_ID}
                    size={BannerAdSize.MEDIUM_RECTANGLE}
                    requestOptions={{ requestNonPersonalizedAdsOnly: true }}
                  />
                </View>
              );
            }
            return <PostCard post={item as Post} onDelete={handleDeletePost} />;
          }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          onEndReached={() => fetchPosts(true)}
          onEndReachedThreshold={0.5}
          ListFooterComponent={renderFooter}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />
          }
          // Optimization props
          initialNumToRender={5}
          windowSize={10}
          removeClippedSubviews={true}
          maxToRenderPerBatch={5}
          updateCellsBatchingPeriod={50}
        />
      )}

      {/* Floating Chat Room Bubble */}
      {showChatBubble && (
        <TouchableOpacity
          style={styles.chatFab}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('ChatRoom')}
        >
          <View style={styles.chatFabIconContainer}>
            <Ionicons name="chatbubbles" size={28} color="#FFFFFF" />
            {/* A small 3d-like highlight */}
            <View style={styles.chatFabHighlight} />
          </View>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  scrollContent: { paddingBottom: theme.spacing.xxl },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  menuIcon: {
    marginRight: 2,
  },
  logo: { fontSize: 28, fontWeight: 'bold', color: theme.colors.primary, letterSpacing: 2 },
  logoWrapper: {
    backgroundColor: '#FFFFFF',
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
  },
  headerActions: { flexDirection: 'row', gap: theme.spacing.sm },
  iconButton: { padding: theme.spacing.xs, position: 'relative' },
  notifBadge: {
    position: 'absolute', top: 6, right: 6, width: 8, height: 8,
    borderRadius: 4, backgroundColor: theme.colors.error,
  },

  // Member Card
  memberCard: {
    margin: theme.spacing.md, borderRadius: theme.borderRadius.lg, backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border, overflow: 'hidden', ...theme.shadows.card,
  },
  memberCardInner: { flexDirection: 'row', alignItems: 'center', padding: theme.spacing.md, gap: theme.spacing.md },
  memberCardStripe: {
    position: 'absolute', left: 0, top: 0, bottom: 0, width: 4,
    backgroundColor: theme.colors.primary,
  },
  memberAvatar: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: theme.colors.primary + '33', alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: theme.colors.primary,
  },
  memberAvatarText: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 20 },
  memberInfo: { flex: 1 },
  memberName: { ...theme.typography.heading3, marginBottom: 2 },
  memberId: { color: theme.colors.primary, fontSize: 13, fontWeight: '600', marginBottom: 2 },
  memberLocation: { color: theme.colors.textSecondary, fontSize: 12 },
  memberCardBtn: { padding: theme.spacing.sm },

  // Volunteer Button
  volunteerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    marginHorizontal: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.md,
  },
  volunteerBtnIcon: {
    marginRight: theme.spacing.md,
  },
  volunteerBtnIconRight: {
    marginLeft: 'auto',
  },
  volunteerBtnTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  volunteerBtnSub: {
    color: '#FFFFFF',
    fontSize: 12,
    opacity: 0.9,
    marginTop: 2,
  },

  // Quick Actions
  quickActionsGrid: {
    flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.sm, marginBottom: theme.spacing.md,
  },
  quickAction: {
    width: (width - theme.spacing.md * 2 - theme.spacing.sm) / 2 - theme.spacing.sm / 2,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
    flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm,
  },
  quickActionIcon: { width: 40, height: 40, borderRadius: theme.borderRadius.sm, alignItems: 'center', justifyContent: 'center' },
  quickActionLabel: { color: theme.colors.text, fontSize: 13, fontWeight: '600', flex: 1 },

  // Section Header
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm, marginTop: theme.spacing.md,
  },
  sectionTitle: { ...theme.typography.heading3, fontSize: 18 },
  seeAll: { color: theme.colors.primary, fontSize: 13, fontWeight: '600' },
  horizontalScroll: { paddingLeft: theme.spacing.md },

  // Campaign Card
  campaignCard: {
    width: 280, backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    borderWidth: 1, borderColor: theme.colors.border, marginRight: theme.spacing.md, overflow: 'hidden',
  },
  campaignBanner: { height: 140, backgroundColor: theme.colors.border },
  campaignCardBody: { padding: theme.spacing.md },
  campaignTitle: { color: theme.colors.text, fontWeight: '700', fontSize: 15, marginBottom: 4 },
  campaignDesc: { color: theme.colors.textSecondary, fontSize: 13, lineHeight: 18, marginBottom: theme.spacing.sm },
  campaignFooter: { flexDirection: 'row', alignItems: 'center' },
  campaignParticipants: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  campaignParticipantsText: { color: theme.colors.textSecondary, fontSize: 12 },

  // Post Card
  postCard: {
    marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
  },
  postHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.sm, gap: theme.spacing.sm },
  postAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: theme.colors.primary + '33', alignItems: 'center', justifyContent: 'center',
  },
  postAvatarText: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 16 },
  postMeta: { flex: 1 },
  postAuthor: { color: theme.colors.text, fontWeight: '600', fontSize: 14 },
  postTime: { color: theme.colors.textSecondary, fontSize: 12 },
  postContent: { color: theme.colors.text, fontSize: 14, lineHeight: 21, marginBottom: theme.spacing.md },
  postActions: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: theme.spacing.sm, gap: theme.spacing.lg },
  postAction: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  postActionText: { color: theme.colors.textSecondary, fontSize: 13 },

  // Event Card
  eventCard: {
    width: 240, backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    borderWidth: 1, borderColor: theme.colors.border, marginRight: theme.spacing.md, overflow: 'hidden',
  },
  eventBanner: { height: 120, backgroundColor: theme.colors.border, position: 'relative' },
  eventDateBadge: {
    position: 'absolute', top: theme.spacing.sm, left: theme.spacing.sm,
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.sm,
    paddingHorizontal: theme.spacing.sm, paddingVertical: 4, alignItems: 'center',
  },
  eventDay: { color: '#fff', fontWeight: 'bold', fontSize: 18, lineHeight: 22 },
  eventMonth: { color: '#fff', fontSize: 11, fontWeight: '600' },
  eventCardBody: { padding: theme.spacing.md },
  eventTitle: { color: theme.colors.text, fontWeight: '700', fontSize: 14, marginBottom: theme.spacing.xs },
  eventMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  eventMetaText: { color: theme.colors.textSecondary, fontSize: 12 },

  // Petition Card
  petitionCard: {
    marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
  },
  petitionBadge: {
    alignSelf: 'flex-start', backgroundColor: theme.colors.primary + '22',
    borderRadius: theme.borderRadius.full, paddingHorizontal: theme.spacing.sm, paddingVertical: 3,
    marginBottom: theme.spacing.sm,
  },
  petitionBadgeText: { color: theme.colors.primary, fontSize: 11, fontWeight: '700' },
  petitionTitle: { color: theme.colors.text, fontWeight: '700', fontSize: 16, marginBottom: theme.spacing.xs },
  petitionDesc: { color: theme.colors.textSecondary, fontSize: 13, lineHeight: 18, marginBottom: theme.spacing.sm },
  petitionStats: { marginBottom: 2 },
  petitionCount: { color: theme.colors.textSecondary, fontSize: 13 },
  signBtn: {
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.sm, alignItems: 'center',
  },
  signBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  // Volunteer
  volunteerCard: {
    width: 120, backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
    alignItems: 'center', marginRight: theme.spacing.sm,
  },
  volunteerIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.sm },
  volunteerLabel: { color: theme.colors.text, fontSize: 12, fontWeight: '600', textAlign: 'center' },

  // Drawer (removed/moved logic but kept styles for safety if used)
  drawerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', flexDirection: 'row' },
  drawerContent: { width: '75%', maxWidth: 320, backgroundColor: theme.colors.surface, height: '100%', paddingVertical: 40, paddingHorizontal: theme.spacing.md, ...theme.shadows.cardLarge },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.xl, gap: theme.spacing.md },
  drawerLogo: { width: 48, height: 48, resizeMode: 'contain' },
  drawerTitle: { ...theme.typography.heading3, flex: 1, color: theme.colors.primary },
  drawerMenu: { flex: 1, gap: theme.spacing.sm },
  drawerItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.sm, gap: theme.spacing.md },
  drawerIconBox: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  drawerItemText: { color: theme.colors.text, fontSize: 16, fontWeight: '600' },
  drawerDivider: { height: 1, backgroundColor: theme.colors.border, marginVertical: theme.spacing.md },

  // Chat FAB
  chatFab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#8B5CF6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  chatFabIconContainer: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  chatFabHighlight: {
    position: 'absolute',
    top: 4,
    left: 8,
    width: 20,
    height: 10,
    backgroundColor: 'rgba(255,255,255,0.4)',
    borderRadius: 10,
    transform: [{ rotate: '-30deg' }],
  },
}));

export default HomeScreen;
