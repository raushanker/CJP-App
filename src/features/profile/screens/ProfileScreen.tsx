import React, { useState, useEffect, useCallback } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View, Text, StyleSheet, TouchableOpacity, Alert, Share, Dimensions, ActivityIndicator
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Button, PostCard, EventCard, CampaignCard, AppHeader, Avatar, UserName } from '../../../shared/components';
import { SavedItemCard } from '../../../shared/components/SavedItemCard';
import { useAuthStore } from '../../../store/useAuthStore';
import { db } from '../../../core/firebase';
import { collection, query, where, getDocs, orderBy, doc, getDoc, limit, startAfter } from 'firebase/firestore';
import type { Post, Event, Campaign, User } from '../../../shared/types';
import { useTranslation } from '../../../core/i18n';
import { Tabs, MaterialTabBar } from 'react-native-collapsible-tab-view';

const TabContent = ({ tab, targetUserId, profileUser, currentUser, navigation }: any) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { t } = useTranslation();
  
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastDoc, setLastDoc] = useState<any>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const fetchData = useCallback(async (isLoadMore = false) => {
    if (!targetUserId) return;
    if (isLoadMore && !hasMore) return;
    
    if (isLoadMore) {
      setIsLoadingMore(true);
    } else {
      if (!refreshing) setIsLoading(true);
    }

    try {
      let q;
      const pageSize = 10;
      
      if (tab === 'Saved') {
        const sortedSaved = [...(profileUser?.savedItems || [])].sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
        setData(sortedSaved);
        setHasMore(false);
        setIsLoading(false);
        setIsLoadingMore(false);
        return;
      }

      if (tab === 'Posts') {
        q = query(collection(db, 'posts'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), limit(pageSize));
      } else if (tab === 'Events') {
        q = query(collection(db, 'events'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), limit(pageSize));
      } else if (tab === 'Campaigns') {
        q = query(collection(db, 'campaigns'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), limit(pageSize));
      }

      if (q && isLoadMore && lastDoc) {
        if (tab === 'Posts') {
          q = query(collection(db, 'posts'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(pageSize));
        } else if (tab === 'Events') {
          q = query(collection(db, 'events'), where('authorId', '==', targetUserId), orderBy('createdAt', 'desc'), startAfter(lastDoc), limit(pageSize));
        } else if (tab === 'Campaigns') {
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
            setData(prev => [...prev, ...items]);
          } else {
            setData(items);
          }
          
          setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
          setHasMore(items.length === pageSize);
        } catch (indexErr) {
          console.warn('Index not available, using fallback query:', indexErr);
          let fallbackQ;
          if (tab === 'Posts') {
            fallbackQ = query(collection(db, 'posts'), where('authorId', '==', targetUserId), limit(pageSize));
            if (isLoadMore && lastDoc) fallbackQ = query(collection(db, 'posts'), where('authorId', '==', targetUserId), startAfter(lastDoc), limit(pageSize));
          } else if (tab === 'Events') {
            fallbackQ = query(collection(db, 'events'), where('authorId', '==', targetUserId), limit(pageSize));
            if (isLoadMore && lastDoc) fallbackQ = query(collection(db, 'events'), where('authorId', '==', targetUserId), startAfter(lastDoc), limit(pageSize));
          } else if (tab === 'Campaigns') {
            fallbackQ = query(collection(db, 'campaigns'), where('authorId', '==', targetUserId), limit(pageSize));
            if (isLoadMore && lastDoc) fallbackQ = query(collection(db, 'campaigns'), where('authorId', '==', targetUserId), startAfter(lastDoc), limit(pageSize));
          }
          if (fallbackQ) {
            const snapshot = await getDocs(fallbackQ);
            const items = snapshot.docs
              .filter(docSnap => !docSnap.data().isHidden) // hide auto-moderated content
              .map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
            if (isLoadMore) {
              setData(prev => [...prev, ...items]);
            } else {
              setData(items);
            }
            setLastDoc(snapshot.docs[snapshot.docs.length - 1] || null);
            setHasMore(items.length === pageSize);
          }
        }
      }
    } catch (err) {
      console.error("Failed to fetch data:", err);
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [tab, targetUserId, profileUser?.savedItems, hasMore, lastDoc, refreshing]);

  useEffect(() => {
    fetchData();
  }, []); // Run once on mount, then manage via refresh

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData(false);
    setRefreshing(false);
  };

  const handleDeleteActivity = (id: string) => {
    setData(prev => prev.filter(item => item.id !== id));
  };

  const renderItem = ({ item }: { item: any }) => {
    if (tab === 'Posts') {
      return (
        <View style={{ marginBottom: 16, paddingHorizontal: 16, marginTop: 16 }}>
          <PostCard post={item as Post} currentUserId={currentUser?.id} onDelete={handleDeleteActivity} />
        </View>
      );
    } else if (tab === 'Events') {
      return (
        <View style={{ marginBottom: 16, paddingHorizontal: 16, marginTop: 16 }}>
          <EventCard event={item as Event} onDelete={handleDeleteActivity} />
        </View>
      );
    } else if (tab === 'Campaigns') {
      return (
        <View style={{ marginBottom: 16, paddingHorizontal: 16, marginTop: 16 }}>
          <CampaignCard campaign={item as Campaign} onDelete={handleDeleteActivity} />
        </View>
      );
    } else if (tab === 'Saved') {
      return (
        <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
          <SavedItemCard 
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
        </View>
      );
    }
    return null;
  };

  return (
    <Tabs.FlatList
      data={data}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      showsVerticalScrollIndicator={false}
      onRefresh={onRefresh}
      refreshing={refreshing}
      contentContainerStyle={{ paddingBottom: 100 }}
      ListEmptyComponent={
        <View style={{ padding: 32, alignItems: 'center' }}>
          {isLoading ? (
            <ActivityIndicator color={theme.colors.primary} />
          ) : (
            <Text style={{ color: theme.colors.textSecondary }}>{t('No activity yet.')}</Text>
          )}
        </View>
      }
      ListFooterComponent={
        hasMore ? (
          <TouchableOpacity 
            style={styles.viewAllBtn} 
            onPress={() => fetchData(true)}
            disabled={isLoadingMore}
          >
            <Text style={styles.viewAllText}>
              {isLoadingMore ? t('Loading...') : t('Load More')}
            </Text>
          </TouchableOpacity>
        ) : null
      }
    />
  );
};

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

  const availableTabs = isOwnProfile ? ['Posts', 'Events', 'Campaigns', 'Saved'] : ['Posts', 'Events', 'Campaigns'];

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

  const renderHeader = () => (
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
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <AppHeader 
        title={isOwnProfile ? t('Profile') : profileUser?.fullName || t('Profile')} 
        showBack={!isOwnProfile}
        rightActions={headerRightActions}
      />
      <Tabs.Container
        renderHeader={renderHeader}
        renderTabBar={(props) => (
          <MaterialTabBar
            {...props}
            indicatorStyle={{ backgroundColor: theme.colors.primary, height: 2 }}
            activeColor={theme.colors.primary}
            inactiveColor={theme.colors.textSecondary}
            labelStyle={{ fontWeight: '600', textTransform: 'capitalize' }}
            scrollEnabled={availableTabs.length > 3}
          />
        )}
      >
        {availableTabs.map(tab => (
          <Tabs.Tab key={tab} name={t(tab)}>
            <TabContent 
              tab={tab} 
              targetUserId={targetUserId} 
              profileUser={profileUser} 
              currentUser={currentUser}
              navigation={navigation}
            />
          </Tabs.Tab>
        ))}
      </Tabs.Container>
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  headerBtn: { padding: theme.spacing.xs },
  
  // Profile
  profileHeader: { alignItems: 'center', paddingVertical: theme.spacing.xl, paddingHorizontal: theme.spacing.md, backgroundColor: theme.colors.background },
  avatarWrap: { marginBottom: theme.spacing.md },
  avatar: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: theme.colors.primary + '33', alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: theme.colors.primary, overflow: 'hidden'
  },
  name: { ...theme.typography.heading2, color: theme.colors.text },
  usernameText: { color: theme.colors.textSecondary, fontSize: 14, marginBottom: 8 },
  headline: { color: theme.colors.text, fontSize: 16, marginBottom: 8, textAlign: 'center', paddingHorizontal: 20 },
  addHeadlineText: { color: theme.colors.primary, fontSize: 14, marginBottom: 8 },
  location: { color: theme.colors.textSecondary, fontSize: 14, marginBottom: 4 },
  memberSince: { color: theme.colors.textSecondary, fontSize: 12 },
  actionBtns: { marginTop: theme.spacing.md },
  
  viewAllBtn: { padding: theme.spacing.md, alignItems: 'center', marginTop: theme.spacing.sm },
  viewAllText: { color: theme.colors.primary, fontWeight: 'bold' }
}));

export default ProfileScreen;
