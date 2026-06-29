import React, { useCallback, useEffect, useState } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';
import { SearchableSelectModal } from '../../../shared/components';
import { INDIA_STATES_DISTRICTS } from '../../../shared/data/indiaStates';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { useAdminSecurity } from '../../../core/hooks/useAdminSecurity';
import { db } from '../../../core/firebase';
import { uploadImage } from '../../../core/cloudinary';
import { useAuthStore } from '../../../store/useAuthStore';
import {
  collection,
  query,
  orderBy,
  getDocs,
  doc,
  deleteDoc,
  updateDoc,
  where,
  limit,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { showToast } from '../../../shared/components/Toast';

// ── Constants ────────────────────────────────────────────
const SUPER_ADMIN_EMAIL = 'rkisonline72@gmail.com';

const REPORT_COLOR: Record<string, string> = {
  post: '#8B5CF6',
  event: '#3B82F6',
  campaign: '#EC4899',
};

// ── Types ────────────────────────────────────────────────
interface Report {
  id: string;
  targetId: string;
  targetType: 'post' | 'event' | 'campaign';
  reason: string;
  details: string;
  reportedBy: string;
  status: 'pending' | 'reviewed' | 'dismissed';
  createdAt: any;
}

interface AdminUser {
  id: string;
  email: string;
  fullName?: string;
  isAdmin: boolean;
}

type Tab = 'reports' | 'users' | 'notifications';

// ── Component ────────────────────────────────────────────
const AdminDashboardScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();

  // Tabs
  const [activeTab, setActiveTab] = useState<Tab>('reports');

  // Reports
  const [reports, setReports] = useState<Report[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'dismissed'>('pending');

  // Stats
  const [showLiveStats, setShowLiveStats] = useState(false);
  const [stats, setStats] = useState({
    posts: 0, events: 0, campaigns: 0,
    users: 0, totalReports: 0, hiddenContent: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);

  // Admin management
  const [emailInput, setEmailInput] = useState('');
  const [searchingUser, setSearchingUser] = useState(false);
  const [foundUser, setFoundUser] = useState<AdminUser | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  // Notifications
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');
  const [notifImage, setNotifImage] = useState('');
  const [notifState, setNotifState] = useState('');
  const [notifDistrict, setNotifDistrict] = useState('');
  const [notifLink, setNotifLink] = useState('');
  const [sendingNotif, setSendingNotif] = useState(false);
  const [showAdditionalOptions, setShowAdditionalOptions] = useState(false);
  const [showStateModal, setShowStateModal] = useState(false);
  const [showDistrictModal, setShowDistrictModal] = useState(false);
  const stateOptions = Object.keys(INDIA_STATES_DISTRICTS).sort();
  const districtOptions = notifState ? INDIA_STATES_DISTRICTS[notifState] || ['Other'] : [];
  const { user } = useAuthStore();
  const { executeAdminAction } = useAdminSecurity();

  // ── Fetch helpers ──────────────────────────────────────
  const fetchStats = async () => {
    setLoadingStats(true);
    try {
      const [posts, events, campaigns, users, allReports, hp, he, hc] = await Promise.all([
        getDocs(query(collection(db, 'posts'), limit(1000))),
        getDocs(query(collection(db, 'events'), limit(1000))),
        getDocs(query(collection(db, 'campaigns'), limit(1000))),
        getDocs(query(collection(db, 'users'), limit(1000))),
        getDocs(query(collection(db, 'reports'), limit(1000))),
        getDocs(query(collection(db, 'posts'), where('isHidden', '==', true))),
        getDocs(query(collection(db, 'events'), where('isHidden', '==', true))),
        getDocs(query(collection(db, 'campaigns'), where('isHidden', '==', true))),
      ]);
      setStats({
        posts: posts.size, events: events.size, campaigns: campaigns.size,
        users: users.size, totalReports: allReports.size,
        hiddenContent: hp.size + he.size + hc.size,
      });
    } catch (e) {
      console.log('Stats fetch error:', e);
    } finally {
      setLoadingStats(false);
    }
  };

  const fetchReports = async () => {
    try {
      const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      setReports(snap.docs.map(d => ({ id: d.id, ...d.data() } as Report)));
    } catch {
      setReports([]);
    } finally {
      setLoadingReports(false);
    }
  };

  const fetchAdmins = async () => {
    setLoadingAdmins(true);
    try {
      const q = query(collection(db, 'users'), where('isAdmin', '==', true), limit(50));
      const snap = await getDocs(q);
      setAdminUsers(snap.docs.map(d => ({ id: d.id, ...d.data() } as AdminUser)));
    } catch {
      showToast('Could not load admins', 'error');
    } finally {
      setLoadingAdmins(false);
    }
  };

  const refresh = useCallback(() => {
    setRefreshing(true);
    fetchStats().finally(() => setRefreshing(false));
    if (activeTab === 'users') fetchAdmins();
  }, [activeTab]);

  const handlePickNotifImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.6,
    });
    if (!result.canceled && result.assets && result.assets[0].uri) {
      setNotifImage(result.assets[0].uri);
    }
  };

  const handleSendNotification = async () => {
    if (!notifTitle.trim() || !notifBody.trim()) {
      showToast('Title and body are required', 'error');
      return;
    }
    setSendingNotif(true);

    await executeAdminAction('SEND_NOTIFICATION', { title: notifTitle, state: notifState, district: notifDistrict }, async () => {
      let imageUrl = '';
      if (notifImage) {
        const res = await uploadImage(notifImage, 'notifications');
        imageUrl = res.secure_url;
      }

      // 1. Save to Global Notifications History in Firestore
      await addDoc(collection(db, 'global_notifications'), {
        title: notifTitle.trim(),
        body: notifBody.trim(),
        imageUrl,
        audience: 'everyone',
        stateFilter: notifState.trim(),
        districtFilter: notifDistrict.trim(),
        link: notifLink.trim(),
        type: 'announcement',
        createdAt: serverTimestamp(),
        authorId: user?.id || 'admin',
      });

      // 2. Client-side broadcasting to Expo Push API
      // Fetch users based on filters
      let userQuery = query(collection(db, 'users'));
      
      if (notifState.trim()) {
        userQuery = query(userQuery, where('state', '==', notifState.trim()));
      }
      if (notifDistrict.trim()) {
        userQuery = query(userQuery, where('district', '==', notifDistrict.trim()));
      }

      const userDocs = await getDocs(userQuery);
      
      let pushTokens: string[] = [];
      userDocs.forEach(d => {
        const data = d.data();
        if (data.expoPushTokens && Array.isArray(data.expoPushTokens)) {
          pushTokens = pushTokens.concat(data.expoPushTokens);
        }
      });
      
      // Remove duplicate tokens
      pushTokens = [...new Set(pushTokens)];
      
      if (pushTokens.length > 0) {
        // Chunk into batches of 100 as recommended by Expo
        const chunkSize = 100;
        let actualSentCount = 0;
        
        for (let i = 0; i < pushTokens.length; i += chunkSize) {
          const chunk = pushTokens.slice(i, i + chunkSize);
          
          const messages = chunk.map(token => ({
            to: token,
            sound: 'default',
            title: notifTitle.trim(),
            body: notifBody.trim(),
            data: { link: notifLink.trim(), imageUrl },
          }));
          
          const response = await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              'Accept-encoding': 'gzip, deflate',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(messages),
          });
          
          if (response.ok) {
            const result = await response.json();
            if (result.data) {
              const successCount = result.data.filter((ticket: any) => ticket.status === 'ok').length;
              actualSentCount += successCount;
              
              // Clean up invalid tokens
              const invalidTokens: string[] = [];
              result.data.forEach((ticket: any, index: number) => {
                if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
                  invalidTokens.push(messages[index].to);
                }
              });
              
              if (invalidTokens.length > 0) {
                // We should theoretically remove these tokens from the respective users in Firestore.
                // For now, we will just log them so they don't cause confusion.
                console.log(`Found ${invalidTokens.length} expired/invalid tokens.`);
              }
            }
          }
        }
        
        if (actualSentCount > 0) {
          showToast(`✅ Successfully sent to ${actualSentCount} active devices!`, 'success');
        } else {
          showToast(`⚠️ No active devices found. (Tokens were invalid, expired, or FCM not configured in Expo)`, 'error');
        }
      } else {
        showToast('No devices found matching your filters.', 'error');
      }

      setNotifTitle('');
      setNotifBody('');
      setNotifImage('');
      setNotifState('');
      setNotifDistrict('');
      setNotifLink('');
    }).catch(e => {
      Alert.alert('Error', e.message);
    }).finally(() => {
      setSendingNotif(false);
    });
  };

  useEffect(() => {
    Promise.all([fetchReports(), fetchAdmins()]);
  }, []);

  // ── Admin management ───────────────────────────────────
  const handleSearchUser = async () => {
    const email = emailInput.trim().toLowerCase();
    if (!email) { showToast('Enter an email address', 'error'); return; }
    setSearchingUser(true);
    setFoundUser(null);
    try {
      const snap = await getDocs(
        query(collection(db, 'users'), where('email', '==', email), limit(1))
      );
      if (snap.empty) {
        showToast('User not found. They must log in to the app first.', 'error');
      } else {
        const d = snap.docs[0];
        setFoundUser({ id: d.id, ...d.data() } as AdminUser);
      }
    } catch {
      showToast('Search failed. Check permissions.', 'error');
    } finally {
      setSearchingUser(false);
    }
  };

  const handleGrantAdmin = (target: AdminUser) => {
    Alert.alert(
      '🛡️ Grant Admin Access',
      `Make "${target.email}" an admin?\n\nThis gives full access to the admin panel, content moderation, and user management.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Grant Admin',
          onPress: async () => {
            await executeAdminAction('GRANT_ADMIN', { targetId: target.id, email: target.email }, async () => {
              await updateDoc(doc(db, 'users', target.id), { isAdmin: true });
              showToast(`✅ Admin granted to ${target.email}`, 'success');
              setFoundUser(prev => prev ? { ...prev, isAdmin: true } : null);
              fetchAdmins();
            }).catch(() => showToast('Failed to grant admin', 'error'));
          },
        },
      ]
    );
  };

  const handleRevokeAdmin = (target: AdminUser) => {
    if (target.email === SUPER_ADMIN_EMAIL) {
      showToast('⛔ Super admin cannot be demoted', 'error');
      return;
    }
    Alert.alert(
      '⚠️ Revoke Admin Access',
      `Remove admin from "${target.email}"?\n\nThey will no longer see the Admin Panel.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Revoke',
          style: 'destructive',
          onPress: async () => {
            await executeAdminAction('REVOKE_ADMIN', { targetId: target.id, email: target.email }, async () => {
              await updateDoc(doc(db, 'users', target.id), { isAdmin: false });
              showToast(`Admin revoked from ${target.email}`, 'success');
              setFoundUser(prev => prev ? { ...prev, isAdmin: false } : null);
              fetchAdmins();
            }).catch(() => showToast('Failed to revoke admin', 'error'));
          },
        },
      ]
    );
  };

  // ── Report actions ─────────────────────────────────────
  const handleDismiss = (report: Report) => {
    Alert.alert('Dismiss Report', 'Mark as reviewed and dismiss?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Dismiss',
        onPress: async () => {
          await executeAdminAction('DISMISS_REPORT', { reportId: report.id, targetId: report.targetId, targetType: report.targetType }, async () => {
            await updateDoc(doc(db, 'reports', report.id), { status: 'dismissed' });
            setReports(prev => prev.map(r => r.id === report.id ? { ...r, status: 'dismissed' } : r));
            showToast('Report dismissed', 'success');
          }).catch(() => showToast('Failed to dismiss', 'error'));
        },
      },
    ]);
  };

  const handleDeleteContent = (report: Report) => {
    const col = report.targetType === 'post' ? 'posts' : report.targetType === 'event' ? 'events' : 'campaigns';
    Alert.alert(`Delete ${report.targetType}?`, 'Permanently removes the reported content.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await executeAdminAction('DELETE_CONTENT', { reportId: report.id, targetId: report.targetId, targetType: report.targetType }, async () => {
            await deleteDoc(doc(db, col, report.targetId));
            await updateDoc(doc(db, 'reports', report.id), { status: 'reviewed' });
            setReports(prev => prev.map(r => r.id === report.id ? { ...r, status: 'reviewed' } : r));
            showToast('Content deleted', 'success');
            fetchStats();
          }).catch(() => showToast('Failed to delete', 'error'));
        },
      },
    ]);
  };

  const handleRestoreContent = (report: Report) => {
    const col = report.targetType === 'post' ? 'posts' : report.targetType === 'event' ? 'events' : 'campaigns';
    Alert.alert('Restore Content?', 'Un-hide the content so users can see it again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Restore',
        onPress: async () => {
          await executeAdminAction('RESTORE_CONTENT', { reportId: report.id, targetId: report.targetId, targetType: report.targetType }, async () => {
            await updateDoc(doc(db, col, report.targetId), { isHidden: false, hiddenReason: null, hiddenAt: null });
            await updateDoc(doc(db, 'reports', report.id), { status: 'dismissed' });
            setReports(prev => prev.map(r => r.id === report.id ? { ...r, status: 'dismissed' } : r));
            showToast('Content restored', 'success');
            fetchStats();
          }).catch(() => showToast('Failed to restore', 'error'));
        },
      },
    ]);
  };

  // ── Derived state ──────────────────────────────────────
  const filteredReports = reports.filter(r =>
    activeFilter === 'all' ? true : r.status === activeFilter
  );
  const pendingCount = reports.filter(r => r.status === 'pending').length;

  // ── Render ─────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Admin Dashboard</Text>
        <View style={styles.adminBadge}>
          <Ionicons name="shield" size={12} color="#fff" />
          <Text style={styles.adminBadgeText}>ADMIN</Text>
        </View>
      </View>

      {/* ── Tab Bar ── */}
      <View style={styles.tabRow}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'reports' && styles.tabActive]}
          onPress={() => setActiveTab('reports')}
        >
          <Ionicons
            name="flag"
            size={16}
            color={activeTab === 'reports' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'reports' && styles.tabTextActive]}>
            Reports{pendingCount > 0 ? ` (${pendingCount})` : ''}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'users' && styles.tabActive]}
          onPress={() => setActiveTab('users')}
        >
          <Ionicons
            name="shield-checkmark"
            size={16}
            color={activeTab === 'users' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'users' && styles.tabTextActive]}>
            Manage Admins
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'notifications' && styles.tabActive]}
          onPress={() => setActiveTab('notifications')}
        >
          <Ionicons
            name="notifications"
            size={16}
            color={activeTab === 'notifications' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text style={[styles.tabText, activeTab === 'notifications' && styles.tabTextActive]}>
            Notify All
          </Text>
        </TouchableOpacity>
      </View>

      <KeyboardAwareScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={theme.colors.primary} />}
        contentContainerStyle={[styles.content, { paddingBottom: 150 }]}
        keyboardShouldPersistTaps="handled"
        enableOnAndroid={true}
        extraScrollHeight={80}
      >
          {/* ── Live Stats (always visible unless on notifications tab) ── */}
          {activeTab !== 'notifications' && (
            <View style={styles.statsHeaderRow}>
              <Text style={styles.sectionTitle}>📊 Live Stats</Text>
              <TouchableOpacity 
                style={styles.toggleStatsBtn}
                onPress={() => {
                  const willShow = !showLiveStats;
                  setShowLiveStats(willShow);
                  if (willShow && loadingStats) {
                    fetchStats();
                  }
                }}
              >
                <Text style={styles.toggleStatsBtnText}>
                  {showLiveStats ? 'Hide Stats' : 'Show Stats'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          {activeTab !== 'notifications' && showLiveStats && (
            loadingStats ? (
              <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 16 }} />
            ) : (
              <View style={styles.statsGrid}>
                {[
                  { label: 'Members', value: stats.users, icon: 'people', color: theme.colors.primary },
                  { label: 'Posts', value: stats.posts, icon: 'newspaper', color: '#8B5CF6' },
                  { label: 'Campaigns', value: stats.campaigns, icon: 'megaphone', color: '#EC4899' },
                  { label: 'Events', value: stats.events, icon: 'calendar', color: '#3B82F6' },
                  { label: 'Reports', value: stats.totalReports, icon: 'flag', color: '#F59E0B' },
                  { label: 'Hidden', value: stats.hiddenContent, icon: 'eye-off', color: '#EF4444' },
                ].map((s, i) => (
                  <View key={i} style={styles.statCard}>
                    <View style={[styles.statIcon, { backgroundColor: s.color + '22' }]}>
                      <Ionicons name={s.icon as any} size={18} color={s.color} />
                    </View>
                    <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
                    <Text style={styles.statLabel}>{s.label}</Text>
                  </View>
                ))}
              </View>
            )
          )}

          {/* ══════════════════════════════════════════ */}
          {/*  TAB: REPORTS                             */}
          {/* ══════════════════════════════════════════ */}
          {activeTab === 'reports' && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>🚩 Reports</Text>
                {pendingCount > 0 && (
                  <View style={styles.pendingBadge}>
                    <Text style={styles.pendingBadgeText}>{pendingCount} pending</Text>
                  </View>
                )}
              </View>

              {/* Filter tabs */}
              <View style={styles.filterRow}>
                {(['pending', 'all', 'dismissed'] as const).map(f => (
                  <TouchableOpacity
                    key={f}
                    style={[styles.filterTab, activeFilter === f && styles.filterTabActive]}
                    onPress={() => setActiveFilter(f)}
                  >
                    <Text style={[styles.filterTabText, activeFilter === f && styles.filterTabTextActive]}>
                      {f === 'all' ? 'All' : f === 'pending' ? 'Pending' : 'Dismissed'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {loadingReports ? (
                <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 20 }} />
              ) : filteredReports.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="shield-checkmark" size={48} color={theme.colors.primary} />
                  <Text style={styles.emptyTitle}>No Reports</Text>
                  <Text style={styles.emptySubtitle}>
                    {activeFilter === 'pending' ? 'No pending reports. Community looks clean! 🎉' : 'No reports in this category.'}
                  </Text>
                </View>
              ) : (
                filteredReports.map(report => (
                  <View key={report.id} style={styles.reportCard}>
                    {/* Type + Status */}
                    <View style={styles.reportCardHeader}>
                      <View style={[styles.typeBadge, { backgroundColor: REPORT_COLOR[report.targetType] + '22' }]}>
                        <Ionicons
                          name={report.targetType === 'post' ? 'newspaper' : report.targetType === 'event' ? 'calendar' : 'megaphone'}
                          size={11} color={REPORT_COLOR[report.targetType]}
                        />
                        <Text style={[styles.typeText, { color: REPORT_COLOR[report.targetType] }]}>
                          {report.targetType.toUpperCase()}
                        </Text>
                      </View>
                      <View style={[
                        styles.statusBadge,
                        report.status === 'pending' && { backgroundColor: '#F59E0B22' },
                        report.status === 'dismissed' && { backgroundColor: '#22C55E22' },
                        report.status === 'reviewed' && { backgroundColor: '#EF444422' },
                      ]}>
                        <Text style={[
                          styles.statusText,
                          report.status === 'pending' && { color: '#F59E0B' },
                          report.status === 'dismissed' && { color: '#22C55E' },
                          report.status === 'reviewed' && { color: '#EF4444' },
                        ]}>
                          {report.status}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.reportReason}>🚩 {report.reason}</Text>
                    {report.details ? (
                      <Text style={styles.reportDetails} numberOfLines={2}>{report.details}</Text>
                    ) : null}

                    <View style={styles.reportMeta}>
                      <Text style={styles.reportMetaText}>ID: {report.targetId.slice(0, 14)}…</Text>
                      <Text style={styles.reportMetaText}>
                        {report.createdAt?.toDate?.()?.toLocaleDateString('en-IN') ?? 'Recently'}
                      </Text>
                    </View>

                    {report.status === 'pending' && (
                      <View style={styles.reportActions}>
                        <TouchableOpacity style={[styles.actionBtn, styles.dismissBtn]} onPress={() => handleDismiss(report)}>
                          <Ionicons name="checkmark" size={13} color="#22C55E" />
                          <Text style={[styles.actionBtnText, { color: '#22C55E' }]}>Dismiss</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.actionBtn, styles.restoreBtn]} onPress={() => handleRestoreContent(report)}>
                          <Ionicons name="eye" size={13} color="#3B82F6" />
                          <Text style={[styles.actionBtnText, { color: '#3B82F6' }]}>Restore</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={[styles.actionBtn, styles.deleteBtn]} onPress={() => handleDeleteContent(report)}>
                          <Ionicons name="trash" size={13} color="#EF4444" />
                          <Text style={[styles.actionBtnText, { color: '#EF4444' }]}>Delete</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                ))
              )}
            </>
          )}

          {/* ══════════════════════════════════════════ */}
          {/*  TAB: MANAGE ADMINS                       */}
          {/* ══════════════════════════════════════════ */}
          {activeTab === 'users' && (
            <>
              {/* Security notice */}
              <View style={styles.securityCard}>
                <Ionicons name="lock-closed" size={18} color={theme.colors.primary} />
                <Text style={styles.securityText}>
                  Admin access is highly privileged. Only grant to trusted team members.{'\n'}
                  <Text style={{ fontWeight: '700', color: theme.colors.primary }}>
                    Super admin ({SUPER_ADMIN_EMAIL}) cannot be demoted.
                  </Text>
                </Text>
              </View>

              {/* Search by email */}
              <Text style={styles.sectionTitle}>🔍 Find User by Email</Text>
              <View style={styles.searchRow}>
                <TextInput
                  style={styles.emailInput}
                  placeholder="Enter email address..."
                  placeholderTextColor={theme.colors.textSecondary}
                  value={emailInput}
                  onChangeText={setEmailInput}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  returnKeyType="search"
                  onSubmitEditing={handleSearchUser}
                />
                <TouchableOpacity
                  style={styles.searchBtn}
                  onPress={handleSearchUser}
                  disabled={searchingUser}
                >
                  {searchingUser
                    ? <ActivityIndicator size="small" color="#fff" />
                    : <Ionicons name="search" size={18} color="#fff" />
                  }
                </TouchableOpacity>
              </View>

              {/* Search result card */}
              {foundUser && (
                <View style={styles.foundCard}>
                  <View style={styles.foundInfo}>
                    <View style={styles.foundAvatar}>
                      <Text style={styles.foundAvatarText}>
                        {(foundUser.fullName || foundUser.email || '?')[0].toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.foundName}>{foundUser.fullName || 'Unknown Name'}</Text>
                      <Text style={styles.foundEmail}>{foundUser.email}</Text>
                      <View style={[
                        styles.adminStatusPill,
                        { backgroundColor: foundUser.isAdmin ? '#22C55E22' : '#F59E0B22' }
                      ]}>
                        <Text style={{ color: foundUser.isAdmin ? '#22C55E' : '#F59E0B', fontSize: 11, fontWeight: '700' }}>
                          {foundUser.isAdmin ? '✅ Is Admin' : '⚠️ Not Admin'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {!foundUser.isAdmin ? (
                    <TouchableOpacity
                      style={[styles.actionBtn, { flex: 0, paddingHorizontal: 16, backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }]}
                      onPress={() => handleGrantAdmin(foundUser)}
                    >
                      <Ionicons name="shield-checkmark" size={14} color="#fff" />
                      <Text style={[styles.actionBtnText, { color: '#fff' }]}>Grant Admin</Text>
                    </TouchableOpacity>
                  ) : foundUser.email !== SUPER_ADMIN_EMAIL ? (
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.deleteBtn, { flex: 0, paddingHorizontal: 16 }]}
                      onPress={() => handleRevokeAdmin(foundUser)}
                    >
                      <Ionicons name="shield-outline" size={14} color="#EF4444" />
                      <Text style={[styles.actionBtnText, { color: '#EF4444' }]}>Revoke Admin</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.superAdminTag}>
                      <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }}>👑 SUPER ADMIN</Text>
                    </View>
                  )}
                </View>
              )}

              {/* Current admins list */}
              <Text style={styles.sectionTitle}>🛡️ Current Admins ({adminUsers.length})</Text>
              {loadingAdmins ? (
                <ActivityIndicator color={theme.colors.primary} style={{ marginVertical: 12 }} />
              ) : adminUsers.length === 0 ? (
                <Text style={{ color: theme.colors.textSecondary, fontSize: 14 }}>No admins found.</Text>
              ) : (
                adminUsers.map(admin => (
                  <View key={admin.id} style={styles.adminRow}>
                    <View style={styles.adminRowLeft}>
                      <View style={[styles.foundAvatar, { width: 38, height: 38, borderRadius: 19 }]}>
                        <Text style={[styles.foundAvatarText, { fontSize: 15 }]}>
                          {(admin.fullName || admin.email || '?')[0].toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.adminRowName} numberOfLines={1}>
                          {admin.fullName || 'Unknown'}
                        </Text>
                        <Text style={styles.adminRowEmail} numberOfLines={1}>{admin.email}</Text>
                        {admin.email === SUPER_ADMIN_EMAIL && (
                          <Text style={{ color: theme.colors.primary, fontSize: 10, fontWeight: '800' }}>
                            👑 SUPER ADMIN
                          </Text>
                        )}
                      </View>
                    </View>
                    {admin.email !== SUPER_ADMIN_EMAIL && (
                      <TouchableOpacity
                        style={styles.revokeBtn}
                        onPress={() => handleRevokeAdmin(admin)}
                      >
                        <Ionicons name="close-circle" size={22} color="#EF4444" />
                      </TouchableOpacity>
                    )}
                  </View>
                ))
              )}
            </>
          )}

          {/* ══════════════════════════════════════════ */}
          {/*  TAB: NOTIFICATIONS                       */}
          {/* ══════════════════════════════════════════ */}
          {activeTab === 'notifications' && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Send Push Notification</Text>
              <Text style={styles.sectionDesc}>Target specific users or broadcast to everyone.</Text>


              <TouchableOpacity
                style={styles.additionalOptionsToggle}
                onPress={() => setShowAdditionalOptions(!showAdditionalOptions)}
              >
                <Text style={styles.additionalOptionsToggleText}>
                  Advanced Targeting (State / District)
                </Text>
                <Ionicons
                  name={showAdditionalOptions ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={theme.colors.textSecondary}
                />
              </TouchableOpacity>

              {showAdditionalOptions && (
                <View style={{ gap: 10, marginBottom: 15, backgroundColor: theme.colors.surface, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: theme.colors.border }}>
                  <Text style={{ fontSize: 12, color: theme.colors.textSecondary, marginBottom: 4 }}>Only users matching these filters will receive the notification.</Text>
                  <TouchableOpacity
                    style={styles.selectInput}
                    onPress={() => setShowStateModal(true)}
                  >
                    <Text style={[styles.selectInputText, !notifState && styles.selectInputPlaceholder]}>
                      {notifState || 'Select State (Optional)'}
                    </Text>
                    {notifState ? (
                       <TouchableOpacity onPress={() => { setNotifState(''); setNotifDistrict(''); }} style={{ padding: 4 }}>
                         <Ionicons name="close-circle" size={18} color={theme.colors.textSecondary} />
                       </TouchableOpacity>
                    ) : (
                      <Ionicons name="chevron-down" size={20} color={theme.colors.textSecondary} />
                    )}
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.selectInput}
                    onPress={() => setShowDistrictModal(true)}
                    disabled={!notifState}
                  >
                    <Text style={[styles.selectInputText, !notifDistrict && styles.selectInputPlaceholder]}>
                      {notifDistrict || 'Select District (Optional)'}
                    </Text>
                    {notifDistrict ? (
                       <TouchableOpacity onPress={() => setNotifDistrict('')} style={{ padding: 4 }}>
                         <Ionicons name="close-circle" size={18} color={theme.colors.textSecondary} />
                       </TouchableOpacity>
                    ) : (
                      <Ionicons name="chevron-down" size={20} color={theme.colors.textSecondary} />
                    )}
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Title</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Server Maintenance"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={notifTitle}
                  onChangeText={setNotifTitle}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Message</Text>
                <TextInput
                  style={[styles.input, { height: 100, textAlignVertical: 'top' }]}
                  placeholder="Write your message here..."
                  placeholderTextColor={theme.colors.textSecondary}
                  value={notifBody}
                  onChangeText={setNotifBody}
                  multiline
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.inputLabel}>Deep Link (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. CampaignDetail:12345"
                  placeholderTextColor={theme.colors.textSecondary}
                  value={notifLink}
                  onChangeText={setNotifLink}
                />
              </View>

              <TouchableOpacity style={styles.imagePickerBtn} onPress={handlePickNotifImage}>
                <Ionicons name="image-outline" size={20} color={theme.colors.primary} />
                <Text style={styles.imagePickerText}>
                  {notifImage ? 'Change Image (Compressed)' : 'Attach Image (Auto-compressed)'}
                </Text>
              </TouchableOpacity>

              {notifImage ? (
                <View style={styles.previewContainer}>
                  <Image source={{ uri: notifImage }} style={styles.previewImage} />
                  <TouchableOpacity style={styles.removeImgBtn} onPress={() => setNotifImage('')}>
                    <Ionicons name="close" size={16} color="#FFF" />
                  </TouchableOpacity>
                </View>
              ) : null}

              <TouchableOpacity
                style={[styles.primaryButton, (!notifTitle.trim() || !notifBody.trim()) && { opacity: 0.5 }]}
                onPress={handleSendNotification}
                disabled={sendingNotif || !notifTitle.trim() || !notifBody.trim()}
              >
                {sendingNotif ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <>
                    <Ionicons name="send" size={18} color="#FFF" />
                    <Text style={styles.primaryButtonText}>Send Notification</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          )}

      </KeyboardAwareScrollView>

      <SearchableSelectModal
        visible={showStateModal}
        title="Select State"
        value={notifState}
        options={stateOptions}
        onSelect={(val) => {
          setNotifState(val);
          setNotifDistrict('');
          setShowStateModal(false);
        }}
        onClose={() => setShowStateModal(false)}
      />

      <SearchableSelectModal
        visible={showDistrictModal}
        title="Select District"
        value={notifDistrict}
        options={districtOptions}
        onSelect={(val) => {
          setNotifDistrict(val);
          setShowDistrictModal(false);
        }}
        onClose={() => setShowDistrictModal(false)}
      />
    </SafeAreaView>
  );
};

// ── Styles ───────────────────────────────────────────────
const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: theme.spacing.md, paddingVertical: 14,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  backBtn: { padding: theme.spacing.xs, marginRight: 8 },
  headerTitle: { ...theme.typography.heading2, fontSize: 19, flex: 1 },
  adminBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.full,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  adminBadgeText: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },

  // Tabs
  tabRow: {
    flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  tab: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 12, gap: 6, borderBottomWidth: 2, borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: theme.colors.primary },
  tabText: { fontSize: 13, fontWeight: '600', color: theme.colors.textSecondary },
  tabTextActive: { color: theme.colors.primary },

  // Content
  content: { padding: theme.spacing.md, paddingBottom: 60 },
  section: { marginTop: theme.spacing.md },
  sectionTitle: { ...theme.typography.heading3, fontSize: 16, marginTop: theme.spacing.md, marginBottom: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionDesc: { color: theme.colors.textSecondary, fontSize: 13, marginBottom: theme.spacing.lg },

  // Stats
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: theme.spacing.md },
  statCard: {
    width: '31%', backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: 12, alignItems: 'center',
  },
  statIcon: {
    width: 36, height: 36, borderRadius: 18,
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  statValue: { fontSize: 20, fontWeight: '800', marginBottom: 2 },
  statLabel: { color: theme.colors.textSecondary, fontSize: 11, textAlign: 'center' },

  // Pending badge
  pendingBadge: {
    backgroundColor: '#F59E0B', borderRadius: theme.borderRadius.full,
    paddingHorizontal: 10, paddingVertical: 3,
  },
  pendingBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },

  // Filter row
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: theme.spacing.md, marginTop: 6 },
  filterTab: {
    paddingVertical: 6, paddingHorizontal: 16, borderRadius: theme.borderRadius.full,
    backgroundColor: theme.colors.card, borderWidth: 1, borderColor: theme.colors.border,
  },
  filterTabActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  filterTabText: { color: theme.colors.textSecondary, fontSize: 13, fontWeight: '500' },
  filterTabTextActive: { color: '#fff', fontWeight: '700' },

  // Empty
  emptyBox: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyTitle: { color: theme.colors.text, fontSize: 18, fontWeight: '700' },
  emptySubtitle: { color: theme.colors.textSecondary, fontSize: 14, textAlign: 'center', paddingHorizontal: 20 },

  // Report card
  reportCard: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: theme.spacing.md, marginBottom: 10,
  },
  reportCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  typeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.borderRadius.full,
  },
  typeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.borderRadius.full, marginLeft: 'auto' },
  statusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  reportReason: { color: theme.colors.text, fontSize: 14, fontWeight: '600', marginBottom: 4 },
  reportDetails: { color: theme.colors.textSecondary, fontSize: 13, marginBottom: 8 },
  reportMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  reportMetaText: { color: theme.colors.textSecondary, fontSize: 11 },
  reportActions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, paddingVertical: 8, borderRadius: theme.borderRadius.sm, borderWidth: 1,
  },
  dismissBtn: { borderColor: '#22C55E55', backgroundColor: '#22C55E11' },
  restoreBtn: { borderColor: '#3B82F655', backgroundColor: '#3B82F611' },
  deleteBtn: { borderColor: '#EF444455', backgroundColor: '#EF444411' },
  actionBtnText: { fontSize: 12, fontWeight: '600' },

  // Admin management
  securityCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 10,
    backgroundColor: theme.colors.primary + '15', borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.primary + '44',
    padding: theme.spacing.md, marginBottom: 4,
  },
  securityText: { flex: 1, color: theme.colors.textSecondary, fontSize: 12, lineHeight: 19 },
  searchRow: { flexDirection: 'row', gap: 8, marginBottom: theme.spacing.md },
  emailInput: {
    flex: 1, borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: theme.borderRadius.md, paddingHorizontal: 14, paddingVertical: 11,
    color: theme.colors.text,
  },
  statsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: theme.spacing.md,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  toggleStatsBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: theme.colors.primary + '15',
  },
  toggleStatsBtnText: {
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
  searchBtn: {
    width: 50, height: 50, borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  foundCard: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border,
    padding: theme.spacing.md, marginBottom: theme.spacing.md, gap: 12,
  },
  foundInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  foundAvatar: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: theme.colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  foundAvatarText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  foundName: { color: theme.colors.text, fontSize: 15, fontWeight: '700', marginBottom: 2 },
  foundEmail: { color: theme.colors.textSecondary, fontSize: 13, marginBottom: 5 },
  adminStatusPill: {
    alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3,
    borderRadius: theme.borderRadius.full,
  },
  superAdminTag: {
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6,
    backgroundColor: theme.colors.primary + '15', borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.primary + '33',
  },
  adminRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: 12, marginBottom: 8,
  },
  adminRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  adminRowName: { color: theme.colors.text, fontSize: 14, fontWeight: '600' },
  adminRowEmail: { color: theme.colors.textSecondary, fontSize: 12 },
  revokeBtn: { padding: 4 },
  
  // Notifications
  inputContainer: { marginBottom: theme.spacing.md },
  inputLabel: { color: theme.colors.textSecondary, fontSize: 12, marginBottom: 6, fontWeight: '500' },
  input: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: 8, padding: 12, color: theme.colors.text, fontSize: 15,
  },
  imagePickerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingVertical: 12, paddingHorizontal: 16,
    backgroundColor: theme.colors.primary + '15',
    borderRadius: 8, alignSelf: 'flex-start', marginBottom: theme.spacing.md,
  },
  imagePickerText: { color: theme.colors.primary, fontSize: 14, fontWeight: '600' },
  previewContainer: { position: 'relative', width: '100%', height: 160, marginBottom: theme.spacing.lg },
  previewImage: { width: '100%', height: '100%', borderRadius: 8 },
  removeImgBtn: {
    position: 'absolute', top: 8, right: 8,
    backgroundColor: 'rgba(0,0,0,0.6)', width: 28, height: 28,
    borderRadius: 14, alignItems: 'center', justifyContent: 'center',
  },
  primaryButton: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: theme.colors.primary, paddingVertical: 14, borderRadius: 12,
  },
  primaryButtonText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  additionalOptionsToggle: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 12, paddingHorizontal: 14,
    backgroundColor: theme.colors.card, borderRadius: 8,
    borderWidth: 1, borderColor: theme.colors.border,
    marginBottom: 15,
  },
  additionalOptionsToggleText: { color: theme.colors.text, fontSize: 14, fontWeight: '500' },
  selectInput: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: theme.colors.background,
    borderWidth: 1, borderColor: theme.colors.border,
    borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12,
  },
  selectInputText: { color: theme.colors.text, fontSize: 15, flex: 1 },
  selectInputPlaceholder: { color: theme.colors.textSecondary },
}));


export default AdminDashboardScreen;
