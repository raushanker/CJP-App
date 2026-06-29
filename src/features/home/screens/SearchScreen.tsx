import React, { useState, useEffect } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, ActivityIndicator
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { collection, getDocs, limit, orderBy, query as firestoreQuery } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../../../core/firebase';
import { makeStyles, useAppTheme } from '../../../core/theme';

const RECENT_SEARCHES_KEY = '@cjp_recent_searches';
const TRENDING = ['#GenZRises', '#CJPCampaign', '#YouthFirst', '#CleanIndia', '#DigitalWarrior'];

const SearchScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'campaigns' | 'events' | 'posts'>('all');
  const [isSearching, setIsSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [results, setResults] = useState({ campaigns: [] as any[], events: [] as any[], posts: [] as any[] });
  
  const hasResults = query.trim().length > 1;
  const insets = useSafeAreaInsets();

  useEffect(() => {
    loadRecentSearches();
  }, []);

  const loadRecentSearches = async () => {
    try {
      const stored = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) setRecentSearches(JSON.parse(stored));
    } catch (e) {
      console.error('Failed to load recent searches', e);
    }
  };

  const saveRecentSearch = async (searchTerm: string) => {
    if (!searchTerm.trim()) return;
    try {
      const term = searchTerm.trim();
      let updated = [term, ...recentSearches.filter(s => s.toLowerCase() !== term.toLowerCase())];
      updated = updated.slice(0, 10); // Keep top 10
      setRecentSearches(updated);
      await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save recent search', e);
    }
  };

  const clearRecentSearches = async () => {
    try {
      setRecentSearches([]);
      await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch (e) {
      console.error('Failed to clear recent searches', e);
    }
  };

  useEffect(() => {
    if (!hasResults) {
      setResults({ campaigns: [], events: [], posts: [] });
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setIsSearching(true);
      try {
        const qStr = query.toLowerCase();
        
        // Fetch posts
        const postsSnap = await getDocs(firestoreQuery(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(50)));
        const fetchedPosts = postsSnap.docs.map(d => ({ id: d.id, ...d.data() }))
          .filter((p: any) => (p.content || '').toLowerCase().includes(qStr));

        // Fetch campaigns
        const campSnap = await getDocs(firestoreQuery(collection(db, 'campaigns'), orderBy('createdAt', 'desc'), limit(50)));
        const fetchedCamps = campSnap.docs.map(d => ({ id: d.id, ...d.data() }))
          .filter((c: any) => (c.title || '').toLowerCase().includes(qStr) || (c.shortDescription || '').toLowerCase().includes(qStr));

        // Fetch events
        const eventSnap = await getDocs(firestoreQuery(collection(db, 'events'), orderBy('createdAt', 'desc'), limit(50)));
        const fetchedEvents = eventSnap.docs.map(d => ({ id: d.id, ...d.data() }))
          .filter((e: any) => (e.title || '').toLowerCase().includes(qStr) || (e.venue || '').toLowerCase().includes(qStr));

        setResults({ campaigns: fetchedCamps, events: fetchedEvents, posts: fetchedPosts });
      } catch (err) {
        console.error('Search error', err);
      } finally {
        setIsSearching(false);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      {/* Search Input */}
      <View style={[styles.searchRow, { paddingTop: Math.max(insets.top, 10) }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={theme.colors.textSecondary} style={{ marginRight: theme.spacing.sm }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search campaigns, events, posts..."
            placeholderTextColor={theme.colors.textSecondary}
            value={query}
            onChangeText={setQuery}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => saveRecentSearch(query)}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <FlatList
        data={[]}
        renderItem={null}
        ListHeaderComponent={
          <>
            {!hasResults ? (
              <>
                {/* Recent Searches */}
                {recentSearches.length > 0 && (
                  <View style={styles.section}>
                    <View style={styles.sectionHeaderRow}>
                      <Text style={styles.sectionTitle}>Recent Searches</Text>
                      <TouchableOpacity onPress={clearRecentSearches} style={{ padding: 4 }}>
                        <Text style={styles.clearBtnText}>Clear</Text>
                      </TouchableOpacity>
                    </View>
                    {recentSearches.map((item, idx) => (
                      <TouchableOpacity 
                        key={idx} 
                        style={styles.recentItem} 
                        onPress={() => {
                          setQuery(item);
                          saveRecentSearch(item);
                        }}
                      >
                        <Ionicons name="time-outline" size={16} color={theme.colors.textSecondary} />
                        <Text style={styles.recentText}>{item}</Text>
                        <Ionicons name="arrow-forward-outline" size={14} color={theme.colors.textSecondary} />
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Trending Topics */}
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Trending Topics</Text>
                  <View style={styles.trendingWrap}>
                    {TRENDING.map((tag, idx) => (
                      <TouchableOpacity 
                        key={idx} 
                        style={styles.trendingTag} 
                        onPress={() => {
                          setQuery(tag);
                          saveRecentSearch(tag);
                        }}
                      >
                        <Text style={styles.trendingText}>{tag}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              </>
            ) : (
              <>
                {/* Tab Selector */}
                <View style={styles.tabRow}>
                  {(['all', 'campaigns', 'events', 'posts'] as const).map(tab => {
                    const count = tab === 'all' 
                      ? results.campaigns.length + results.events.length + results.posts.length
                      : results[tab].length;
                    return (
                      <TouchableOpacity
                        key={tab}
                        style={[styles.tab, activeTab === tab && styles.tabActive]}
                        onPress={() => setActiveTab(tab)}
                      >
                        <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                          {tab.charAt(0).toUpperCase() + tab.slice(1)} ({count})
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Results */}
                <View style={styles.section}>
                  {isSearching ? (
                    <View style={styles.emptyResults}>
                      <ActivityIndicator size="large" color={theme.colors.primary} />
                      <Text style={styles.emptyText}>Searching...</Text>
                    </View>
                  ) : (
                    <>
                      {(activeTab === 'all' || activeTab === 'campaigns') && results.campaigns.length > 0 && (
                        <View style={{ marginBottom: 16 }}>
                          {activeTab === 'all' && <Text style={styles.groupHeader}>Campaigns</Text>}
                          {results.campaigns.map(c => (
                            <TouchableOpacity key={c.id} style={styles.resultItem}
                              onPress={() => navigation.navigate('CampaignDetail', { campaignId: c.id })}>
                              <View style={styles.resultIcon}>
                                <Ionicons name="megaphone" size={18} color={theme.colors.primary} />
                              </View>
                              <View style={styles.resultMeta}>
                                <Text style={styles.resultTitle}>{c.title}</Text>
                                <Text style={styles.resultSub}>{c.participantsCount || 0} participants</Text>
                              </View>
                              <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}

                      {(activeTab === 'all' || activeTab === 'events') && results.events.length > 0 && (
                        <View style={{ marginBottom: 16 }}>
                          {activeTab === 'all' && <Text style={styles.groupHeader}>Events</Text>}
                          {results.events.map(e => (
                            <TouchableOpacity key={e.id} style={styles.resultItem}
                              onPress={() => navigation.navigate('EventDetail', { eventId: e.id })}>
                              <View style={styles.resultIcon}>
                                <Ionicons name="calendar" size={18} color='#3B82F6' />
                              </View>
                              <View style={styles.resultMeta}>
                                <Text style={styles.resultTitle}>{e.title}</Text>
                                <Text style={styles.resultSub}>{e.location || e.venue || ''}</Text>
                              </View>
                              <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}

                      {(activeTab === 'all' || activeTab === 'posts') && results.posts.length > 0 && (
                        <View style={{ marginBottom: 16 }}>
                          {activeTab === 'all' && <Text style={styles.groupHeader}>Posts</Text>}
                          {results.posts.map(p => (
                            <TouchableOpacity key={p.id} style={styles.resultItem}
                              onPress={() => navigation.navigate('PostDetail', { postId: p.id })}>
                              <View style={styles.resultIcon}>
                                <Ionicons name="document-text" size={18} color={theme.colors.primary} />
                              </View>
                              <View style={styles.resultMeta}>
                                <Text style={styles.resultTitle} numberOfLines={1}>{p.content || 'Media Post'}</Text>
                                <Text style={styles.resultSub}>By {p.authorName}</Text>
                              </View>
                              <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
                            </TouchableOpacity>
                          ))}
                        </View>
                      )}
                      
                      {(activeTab === 'all' ? results.campaigns.length + results.events.length + results.posts.length === 0 : results[activeTab].length === 0) && (
                        <View style={styles.emptyResults}>
                          <Ionicons name="search-outline" size={40} color={theme.colors.textSecondary} />
                          <Text style={styles.emptyText}>No {activeTab} found for "{query}"</Text>
                        </View>
                      )}
                    </>
                  )}
                </View>
              </>
            )}
          </>
        }
        keyExtractor={(_, i) => String(i)}
      />
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', padding: theme.spacing.md, gap: theme.spacing.sm,
    borderBottomWidth: 1, borderBottomColor: theme.colors.primary,
    backgroundColor: theme.colors.primary,
  },
  backBtn: { padding: theme.spacing.xs },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.full,
    borderWidth: 1, borderColor: theme.colors.border, paddingHorizontal: theme.spacing.md, height: 44,
  },
  searchInput: { flex: 1, color: theme.colors.text, fontSize: 15 },
  section: { paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.md },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.sm },
  sectionTitle: { ...theme.typography.heading3, fontSize: 16, color: theme.colors.text },
  clearBtnText: { color: theme.colors.primary, fontSize: 13, fontWeight: '600' },
  recentItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border, gap: theme.spacing.sm,
  },
  recentText: { flex: 1, color: theme.colors.text, fontSize: 14 },
  trendingWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  trendingTag: {
    backgroundColor: theme.colors.primary + '22', borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs,
  },
  trendingText: { color: theme.colors.primary, fontSize: 13, fontWeight: '600' },
  tabRow: {
    flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: theme.spacing.md, paddingTop: theme.spacing.md, gap: theme.spacing.sm,
  },
  tab: {
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs,
    borderRadius: theme.borderRadius.full, borderWidth: 1, borderColor: theme.colors.border,
  },
  tabActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  tabText: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '600' },
  tabTextActive: { color: '#fff' },
  groupHeader: { color: theme.colors.primary, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4, letterSpacing: 0.5 },
  resultItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border, gap: theme.spacing.md,
  },
  resultIcon: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: theme.colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  resultMeta: { flex: 1 },
  resultTitle: { color: theme.colors.text, fontSize: 14, fontWeight: '600', marginBottom: 2 },
  resultSub: { color: theme.colors.textSecondary, fontSize: 12 },
  emptyResults: { alignItems: 'center', paddingVertical: theme.spacing.xxl, gap: theme.spacing.md },
  emptyText: { color: theme.colors.textSecondary, fontSize: 14 },
}));

export default SearchScreen;
