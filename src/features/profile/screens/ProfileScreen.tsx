import React, { useState, useEffect } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert, Image, Share, RefreshControl, Dimensions
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Button, PostCard, EventCard, CampaignCard, AppHeader, Avatar, UserName } from '../../../shared/components';
import { SavedItemCard } from '../../../shared/components/SavedItemCard';
import { useAuthStore } from '../../../store/useAuthStore';
import { showToast } from '../../../shared/components/Toast';
import { db } from '../../../core/firebase';
import { collection, query, where, getDocs, orderBy, Timestamp, doc, getDoc, limit, startAfter } from 'firebase/firestore';
import type { Post, Event, Campaign, User } from '../../../shared/types';
import { useTranslation } from '../../../core/i18n';

const TABS = ['Posts', 'Events', 'Campaigns', 'Saved'];

const ProfileScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { t } = useTranslation();
  
  const { user: currentUser, isAuthenticated } = useAuthStore();
  const targetUserId = route.params?.userId || currentUser?.id;
  const isOwnProfile = currentUser?.id === targetUserId;

  const [profileUser, setProfileUser] = useState<User | null>(isOwnProfile ? currentUser : null);
  const [activeTab, setActiveTab] = useState('Posts');
  const [activities, setActivities] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const { width } = Dimensions.get('window');
  const availableTabs = isOwnProfile ? ['Posts', 'Events', 'Campaigns', 'Saved'] : ['Posts', 'Events', 'Campaigns'];
  const scrollRef = React.useRef<ScrollView>(null);

  const handleTabPress = (tab: string) => {
    const index = availableTabs.indexOf(tab);
    scrollRef.current?.scrollTo({ x: index * width, animated: true });
    setActiveTab(tab);
  };

  const handleScrollEnd = (event: any) => {
    const x = event.nativeEvent.contentOffset.x;
    const index = Math.round(x / width);
    const newTab = availableTabs[index];
    if (newTab && newTab !== activeTab) {
      setActiveTab(newTab);
    }
  };

  useEffect(() => {
    if (!isOwnProfile && targetUserId) {
      getDoc(doc(db, 'users', targetUserId)).then((snap: any) => {
        if (snap.exists()) {
          setProfileUser({ id: snap.id, ...snap.data() } as User);
        }
      });
    } else {
      setProfileUser(currentUser);
    }
  }, [targetUserId, isOwnProfile, currentUser]);

  const [refreshing, setRefreshing] = useState(false);
  const [lastDoc, setLastDoc] = useState<any>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchActivities = async (isLoadMore = false) => {
    if (!targetUserId) return;
    if (isLoadMore && !hasMore) return;
    
    if (isLoadMore) {
      setIsLoadingMore(true);
    } else {
      setIsLoading(true);
      setActivities([]);
    }

    try {
      let q;
      const pageSize = 10;
      
      if (activeTab === 'Saved') {
        const sortedSaved = [...(profileUser?.savedItems || [])].sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
        setActivities(sortedSaved);
        setHasMore(false);
        setIsLoading(false);
        setIsLoadingMore(false);
        return;
      }

      if (activeTab === 'Posts') {
        q = query(collection(db, 'posts'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), limit(pageSize));
      } else if (activeTab === 'Events') {
        q = query(collection(db, 'events'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), limit(pageSize));
      } else if (activeTab === 'Campaigns') {
        q = query(collection(db, 'campaigns'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), limit(pageSize));
      }

      if (q && isLoadMore && lastDoc) {
        if (activeTab === 'Posts') {
          q = query(collection(db, 'posts'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(pageSize));
        } else if (activeTab === 'Events') {
          q = query(collection(db, 'events'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(pageSize));
        } else if (activeTab === 'Campaigns') {
          q = query(collection(db, 'campaigns'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(pageSize));
        }
      }

      if (q) {
        try {
          const snapshot = await getDocs(q);
          const items = snapshot.docs
            .filter(docSnap => !docSnap.data().isHidden) // hide auto-moderated content
            .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
          
          if (isLoadMore) {
            setActivities(prev => [...prev, ...items]);
          } else {
            setActivities(items);
          }
          
          setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
          setHasMore(items.length === pageSize);
        } catch (indexErr) {
          console.warn('Index not available, using fallback query:', indexErr);
          let fallbackQ;
          if (activeTab === 'Posts') {
            fallbackQ = query(collection(db, 'posts'), where('authorId', '==', targetUserId), limit(pageSize));
            if (isLoadMore && lastDoc) fallbackQ = query(collection(db, 'posts'), where('authorId', '==', targetUserId), startAfter(lastDoc), limit(pageSize));
          } else if (activeTab === 'Events') {
            fallbackQ = query(collection(db, 'events'), where('authorId', '==', targetUserId), limit(pageSize));
            if (isLoadMore && lastDoc) fallbackQ = query(collection(db, 'events'), where('authorId', '==', targetUserId), startAfter(lastDoc), limit(pageSize));
          } else if (activeTab === 'Campaigns') {
            fallbackQ = query(collection(db, 'campaigns'), where('authorId', '==', targetUserId), limit(pageSize));
            if (isLoadMore && lastDoc) fallbackQ = query(collection(db, 'campaigns'), where('authorId', '==', targetUserId), startAfter(lastDoc), limit(pageSize));
          }
          if (fallbackQ) {
            const snapshot = await getDocs(fallbackQ);
            const items = snapshot.docs
              .filter(docSnap => !docSnap.data().isHidden) // hide auto-moderated content
              .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
            if (isLoadMore) {
              setActivities(prev => [...prev, ...items]);
            } else {
              setActivities(items);
            }
            setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
            setHasMore(items.length === pageSize);
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch activities:", err);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    fetchActivities(false);
  }, [activeTab, targetUserId, profileUser?.savedItems]);

  const handleDeleteActivity = (id: string) => {
    // Card components already delete it from the database.
    // Just remove it from the local list.
    setActivities(prev => prev.filter(activity => activity.id !== id));
  };

  const handleShare = async () => {
    const url = `https://play.google.com/store/apps/details?id=cockroachjantaparty.app`;
    await Share.share({
      message: `Download Cockroach Janta Party (CJP) App from playstore:\n${url}`,
      url: url,
    });
  };

  const handleReportBlock = () => {
    Alert.alert('Profile Options', 'Choose an action', [
      { text: 'Report User', style: 'destructive', onPress: () => Alert.alert('Reported', 'User has been reported.') },
      { text: 'Block User', style: 'destructive', onPress: () => Alert.alert('Blocked', 'User has been blocked.') },
      { text: 'Cancel', style: 'cancel' }
    ]);
  };

  const headerRightActions = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <TouchableOpacity onPress={() => navigation.navigate('QRScanner')} style={styles.headerBtn}>
        <Ionicons name="scan" size={22} color="#FFFFFF" />
      </TouchableOpacity>
      {isAuthenticated && isOwnProfile && (
        <TouchableOpacity onPress={handleShare} style={styles.headerBtn}>
          <Ionicons name="share-social" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      )}
      {(!isAuthenticated || isOwnProfile) ? (
        <TouchableOpacity onPress={() => navigation.navigate('Settings')} style={styles.headerBtn}>
          <Ionicons name="settings-outline" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      ) : (
         <TouchableOpacity onPress={handleReportBlock} style={styles.headerBtn}>
          <Ionicons name="ellipsis-vertical" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      )}
    </View>
  );

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
          <AppHeader title={t('Profile')} rightActions={headerRightActions} />
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: theme.spacing.xl }}>
            <Ionicons name="person-circle-outline" size={80} color={theme.colors.textSecondary} />
            <Text style={{ ...theme.typography.heading2, color: theme.colors.text, marginTop: theme.spacing.md }}>{t('Join the Party')}</Text>
            <Text style={{ color: theme.colors.textSecondary, textAlign: 'center', marginTop: theme.spacing.sm, marginBottom: theme.spacing.xl }}>
              {t('Log in to participate in campaigns, sign petitions, and connect with other members.')}
            </Text>
            <Button title={t('Log In / Sign Up')} onPress={() => navigation.navigate('Auth')} style={{ width: '100%' }} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <AppHeader 
        title={isOwnProfile ? t('Profile') : profileUser?.fullName || t('Profile')} 
        showBack={!isOwnProfile}
        rightActions={headerRightActions}
      />
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>

        <ScrollView 
          showsVerticalScrollIndicator={false} 
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl 
              refreshing={refreshing} 
              onRefresh={() => {
                setRefreshing(true);
                fetchActivities(false).finally(() => setRefreshing(false));
              }} 
              tintColor={theme.colors.primary} 
            />
          }
        >
          {/* Profile Header */}
          <View style={styles.profileHeader}>
            <View style={styles.avatarWrap}>
              <View style={styles.avatar}>
                <Avatar 
                  uri={profileUser?.profilePhoto} 
                  userId={profileUser?.id}
                  fallback={profileUser?.fullName}
                  style={{ width: 100, height: 100, borderRadius: 50 }} 
                />
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: theme.spacing.xs }}>
              <UserName userId={profileUser?.id} fallbackName={profileUser?.fullName} style={styles.name} />
              {isOwnProfile && (
                <TouchableOpacity onPress={() => navigation.navigate('EditProfile')}>
                  <Ionicons name="pencil" size={16} color={theme.colors.primary} />
                </TouchableOpacity>
              )}
            </View>
            <UserName userId={profileUser?.id} style={styles.usernameText} showUsername={true} />

            {profileUser?.headline ? (
              <Text style={styles.headline}>{profileUser.headline}</Text>
            ) : isOwnProfile ? (
              <TouchableOpacity onPress={() => navigation.navigate('EditProfile')}>
                <Text style={styles.addHeadlineText}>{t('+ Add Headline/Bio')}</Text>
              </TouchableOpacity>
            ) : null}

            <Text style={styles.location}>{profileUser?.state || 'Unknown'} · {profileUser?.district || 'Unknown'}</Text>
            <Text style={styles.memberSince}>{t('Member since')} {new Date(profileUser?.createdAt || Date.now()).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Text>
            
            {!isOwnProfile && (
              <View style={styles.actionBtns}>
                <Button title={t('Follow')} onPress={() => Alert.alert('Followed')} variant="primary" style={{ width: 120 }} />
              </View>
            )}
          </View>

          {/* Activity Tabs */}
          <View style={styles.tabsContainer}>
            {(isOwnProfile ? ['Posts', 'Events', 'Campaigns', 'Saved'] : ['Posts', 'Events', 'Campaigns']).map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.activeTab]}
                onPress={() => handleTabPress(tab)}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{t(tab)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Activity Feed */}
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handleScrollEnd}
            scrollEventThrottle={16}
          >
            {availableTabs.map((tab) => (
              <View key={tab} style={{ width }}>
                {activeTab === tab ? (
                  <View style={styles.tabContent}>
                    {isLoading ? (
                      <Text style={styles.emptyText}>{t('Loading...')}</Text>
                    ) : activities.length > 0 ? (
                      <>
                        {activities.map(item => {
                          if (activeTab === 'Posts') {
                            return (
                              <View key={item.id} style={{ marginBottom: 16 }}>
                                <PostCard post={item as Post} currentUserId={currentUser?.id} onDelete={handleDeleteActivity} />
                              </View>
                            );
                          } else if (activeTab === 'Events') {
                            return (
                              <View key={item.id} style={{ marginBottom: 16 }}>
                                <EventCard event={item as Event} onDelete={handleDeleteActivity} />
                              </View>
                            );
                          } else if (activeTab === 'Campaigns') {
                            return (
                              <View key={item.id} style={{ marginBottom: 16 }}>
                                <CampaignCard campaign={item as Campaign} onDelete={handleDeleteActivity} />
                              </View>
                            );
                          } else if (activeTab === 'Saved') {
                            return (
                              <SavedItemCard 
                                key={item.id} 
                                item={item} 
                                onPress={() => {
                                  if (item.type === 'campaign') {
                                    navigation.navigate('CampaignDetail', { campaignId: item.id });
                                  } else if (item.type === 'event') {
                                    navigation.navigate('EventDetail', { eventId: item.id });
                                  } else if (item.type === 'post') {
                                    navigation.navigate('PostDetail', { postId: item.id });
                                  }
                                }} 
                              />
                            );
                          }
                          return null;
                        })}
                        {hasMore && (
                          <TouchableOpacity 
                            style={styles.viewAllBtn} 
                            onPress={() => fetchActivities(true)}
                            disabled={isLoadingMore}
                          >
                            <Text style={styles.viewAllText}>
                              {isLoadingMore ? t('Loading...') : t('Load More')}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </>
                    ) : (
                      <Text style={styles.emptyText}>{t('No activity yet.')}</Text>
                    )}
                  </View>
                ) : (
                  <View style={[styles.tabContent, { flex: 1, justifyContent: 'center', alignItems: 'center' }]}>
                  </View>
                )}
              </View>
            ))}
          </ScrollView>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  headerTitle: { ...theme.typography.heading2, fontSize: 22, color: '#fff' },
  headerBtn: { padding: theme.spacing.xs },
  scrollContent: { paddingBottom: theme.spacing.xxl },

  // Profile
  profileHeader: { alignItems: 'center', paddingVertical: theme.spacing.xl, paddingHorizontal: theme.spacing.md },
  avatarWrap: { marginBottom: theme.spacing.md },
  avatar: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: theme.colors.primary + '33', alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: theme.colors.primary, overflow: 'hidden'
  },
  avatarText: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 36 },
  name: { ...theme.typography.heading2, color: theme.colors.text },
  usernameText: { color: theme.colors.textSecondary, fontSize: 14, marginBottom: 8 },
  headline: { color: theme.colors.text, fontSize: 16, marginBottom: 8, textAlign: 'center', paddingHorizontal: 20 },
  addHeadlineText: { color: theme.colors.primary, fontSize: 14, marginBottom: 8 },
  location: { color: theme.colors.textSecondary, fontSize: 14, marginBottom: 4 },
  memberSince: { color: theme.colors.textSecondary, fontSize: 12 },
  actionBtns: { marginTop: theme.spacing.md },

  // Tabs
  tabsContainer: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.colors.border, marginBottom: theme.spacing.sm },
  tab: { flex: 1, paddingVertical: theme.spacing.md, alignItems: 'center' },
  activeTab: { borderBottomWidth: 2, borderBottomColor: theme.colors.primary },
  tabText: { color: theme.colors.textSecondary, fontSize: 14, fontWeight: '600' },
  activeTabText: { color: theme.colors.primary },

  // Activity Content
  tabContent: { paddingHorizontal: theme.spacing.md, gap: theme.spacing.sm },
  activityCard: {
    flexDirection: 'row', backgroundColor: theme.colors.surface, 
    borderRadius: theme.borderRadius.md, padding: theme.spacing.sm,
    borderWidth: 1, borderColor: theme.colors.border, alignItems: 'center'
  },
  activityImagePlaceholder: {
    width: 50, height: 50, borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.colors.background, alignItems: 'center', justifyContent: 'center',
    marginRight: theme.spacing.md, overflow: 'hidden'
  },
  activityImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  activityInfo: { flex: 1 },
  activityTitle: { color: theme.colors.text, fontSize: 14, fontWeight: '500', marginBottom: 4 },
  activityMeta: { color: theme.colors.textSecondary, fontSize: 12 },
  emptyText: { color: theme.colors.textSecondary, textAlign: 'center', marginTop: theme.spacing.xl },
  viewAllBtn: { padding: theme.spacing.md, alignItems: 'center', marginTop: theme.spacing.sm },
  viewAllText: { color: theme.colors.primary, fontWeight: 'bold' }
}));

export default ProfileScreen;
