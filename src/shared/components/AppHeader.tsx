import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, Modal, Pressable, StyleSheet, Share, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAppTheme, makeStyles } from '../../core/theme';
import { useAuthStore } from '../../store/useAuthStore';
import { useNotificationStore } from '../../store/useNotificationStore';
import { useTranslation } from '../../core/i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface AppHeaderProps {
  title?: string;
  showBack?: boolean;
  rightActions?: React.ReactNode;
  showSearchAndNotif?: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ title, showBack, rightActions, showSearchAndNotif = false }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  const { isAuthenticated } = useAuthStore();
  const { t } = useTranslation();
  const unreadCount = useNotificationStore(state => state.unreadCount);
  const markAllAsRead = useNotificationStore(state => state.markAllAsRead);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [announcementMsg, setAnnouncementMsg] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  return (
    <>
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 10) }]}>
        <View style={styles.headerLeft}>
          {showBack ? (
            <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.menuBtn}>
              <Ionicons name="arrow-back" size={28} color="#FFFFFF" style={styles.menuIcon} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => setDrawerVisible(true)} activeOpacity={0.7} style={styles.menuBtn}>
              <Ionicons name="menu" size={28} color="#FFFFFF" style={styles.menuIcon} />
            </TouchableOpacity>
          )}
          {title ? (
            <Text style={styles.headerTitle}>{title}</Text>
          ) : (
            <TouchableOpacity onPress={() => navigation.navigate('About')} activeOpacity={0.8} style={styles.logoWrapper}>
              <Image source={require('../../../assets/cjp-logo.png')} style={styles.logoImage} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.headerActions}>
          {showSearchAndNotif && (
            <>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => navigation.navigate('Search')}
              >
                <Ionicons name="search" size={22} color="#FFFFFF" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => {
                  if (isAuthenticated) {
                    markAllAsRead();
                    navigation.navigate('Notifications');
                  } else {
                    navigation.navigate('Auth');
                  }
                }}
              >
                <Ionicons name="notifications" size={22} color="#FFFFFF" />
                {isAuthenticated && unreadCount > 0 && <View style={styles.notifBadge} />}
              </TouchableOpacity>
            </>
          )}
          {rightActions}
        </View>
      </View>

      <Modal visible={drawerVisible} animationType="fade" transparent onRequestClose={() => setDrawerVisible(false)}>
        <View style={styles.drawerOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDrawerVisible(false)} />
          <View style={[styles.drawerContent, { paddingTop: Math.max(insets.top + 20, 40), paddingBottom: Math.max(insets.bottom + 20, 40) }]}>
            <View style={styles.drawerHeader}>
              <Image source={require('../../../assets/cjp-logo.png')} style={styles.drawerLogo} />
              <Text style={styles.drawerTitle}>Cockroach Janta Party</Text>
            </View>
            
            <ScrollView style={styles.drawerMenu} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
              {[
                { label: 'Join CJP', icon: 'person-add', color: theme.colors.primary, url: 'https://www.cockroachjantaparty.com/join' },
                { label: 'Volunteer', icon: 'people', color: '#22C55E', url: 'https://www.cockroachjantaparty.com/volunteer' },
                { label: 'Protest', icon: 'megaphone', color: '#EF4444', url: 'https://www.cockroachjantaparty.com/protests' },
                { label: 'Petitions', icon: 'document-text', color: '#3B82F6', url: 'https://www.cockroachjantaparty.com/petitions/' },
                { label: 'Chat Room', icon: 'chatbubbles', color: '#8B5CF6', screen: 'ChatRoom' },
              ].map((item, idx) => (
                <TouchableOpacity 
                  key={idx} 
                  style={styles.drawerItem} 
                  onPress={async () => {
                    setDrawerVisible(false);
                    if (item.screen) {
                      navigation.navigate(item.screen);
                      return;
                    }
                    const Network = require('expo-network');
                    const networkState = await Network.getNetworkStateAsync();
                    
                    if (!networkState.isConnected) {
                      navigation.navigate('Error' as any, { 
                        title: 'No Network', 
                        message: 'Please check your internet connection or connect to Wi-Fi to view this link.',
                        isNetwork: true 
                      });
                      return;
                    }
                    
                    navigation.navigate('WebViewBrowser', { url: item.url, title: item.label });
                  }}
                >
                  <View style={[styles.drawerIconBox, { backgroundColor: item.color + '22' }]}>
                    <Ionicons name={item.icon as any} size={22} color={item.color} />
                  </View>
                  <Text style={styles.drawerItemText}>{t(item.label)}</Text>
                </TouchableOpacity>
              ))}

              <View style={styles.drawerDivider} />

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => {
                  setDrawerVisible(false);
                  if (isAuthenticated) {
                    navigation.navigate('MemberCard');
                  } else {
                    navigation.navigate('Auth');
                  }
                }}
              >
                <View style={[styles.drawerIconBox, { backgroundColor: theme.colors.textSecondary + '22' }]}>
                  <Ionicons name="card-outline" size={22} color={theme.colors.text} />
                </View>
                <Text style={styles.drawerItemText}>{t('Membership Card')}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => {
                  setDrawerVisible(false);
                  navigation.navigate('About');
                }}
              >
                <View style={[styles.drawerIconBox, { backgroundColor: '#B4530922' }]}>
                  <Ionicons name="information-circle" size={22} color="#B45309" />
                </View>
                <Text style={styles.drawerItemText}>{t('About CJP')}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={async () => {
                  setDrawerVisible(false);
                  try {
                    await Share.share({
                      message: `Download Cockroach Janta Party (CJP) App from playstore:\nhttps://play.google.com/store/apps/details?id=cockroachjantaparty.app`,
                    });
                  } catch (error) {
                    console.error("Error sharing app:", error);
                  }
                }}
              >
                <View style={[styles.drawerIconBox, { backgroundColor: '#10B98122' }]}>
                  <Ionicons name="share-social-outline" size={22} color="#10B981" />
                </View>
                <Text style={styles.drawerItemText}>{t('Share App')}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.drawerItem} 
                onPress={() => {
                  setDrawerVisible(false);
                  navigation.navigate('Settings');
                }}
              >
                <View style={[styles.drawerIconBox, { backgroundColor: '#6B728022' }]}>
                  <Ionicons name="settings-outline" size={22} color="#6B7280" />
                </View>
                <Text style={styles.drawerItemText}>{t('Settings')}</Text>
              </TouchableOpacity>

              {!showMore ? (
                <TouchableOpacity style={styles.drawerItem} onPress={() => setShowMore(true)}>
                  <View style={[styles.drawerIconBox, { backgroundColor: '#F3F4F6' }]}>
                    <Ionicons name="chevron-down-outline" size={22} color="#6B7280" />
                  </View>
                  <Text style={styles.drawerItemText}>{t('View All')}</Text>
                </TouchableOpacity>
              ) : (
                <>
                  <TouchableOpacity style={styles.drawerItem} onPress={() => { setDrawerVisible(false); setAnnouncementMsg('Not any official announcement by the Party.\n\nThank you!'); }}>
                    <View style={[styles.drawerIconBox, { backgroundColor: '#F59E0B22' }]}>
                      <Ionicons name="cash-outline" size={22} color="#F59E0B" />
                    </View>
                    <Text style={styles.drawerItemText}>{t('Donate / Contribute')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.drawerItem} onPress={() => { setDrawerVisible(false); setAnnouncementMsg('Not any official announcement by the Party.\n\nThank you!'); }}>
                    <View style={[styles.drawerIconBox, { backgroundColor: '#8B5CF622' }]}>
                      <Ionicons name="book-outline" size={22} color="#8B5CF6" />
                    </View>
                    <Text style={styles.drawerItemText}>{t('Our Manifestos')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.drawerItem} onPress={() => setShowMore(false)}>
                    <View style={[styles.drawerIconBox, { backgroundColor: '#F3F4F6' }]}>
                      <Ionicons name="chevron-up-outline" size={22} color="#6B7280" />
                    </View>
                    <Text style={styles.drawerItemText}>{t('Show Less')}</Text>
                  </TouchableOpacity>
                </>
              )}

              {isAuthenticated ? (
                <TouchableOpacity 
                  style={styles.drawerItem} 
                  onPress={async () => {
                    setDrawerVisible(false);
                    try {
                      const { auth } = require('../../core/firebase');
                      const { signOut } = require('firebase/auth');
                      await signOut(auth);
                      useAuthStore.getState().logout();
                    } catch (e) {
                      console.log('Logout error', e);
                    }
                  }}
                >
                  <View style={[styles.drawerIconBox, { backgroundColor: theme.colors.error + '22' }]}>
                    <Ionicons name="log-out-outline" size={22} color={theme.colors.error} />
                  </View>
                  <Text style={[styles.drawerItemText, { color: theme.colors.error }]}>{t('Log Out')}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity 
                  style={styles.drawerItem} 
                  onPress={() => {
                    setDrawerVisible(false);
                    navigation.navigate('Auth');
                  }}
                >
                  <View style={[styles.drawerIconBox, { backgroundColor: theme.colors.primary + '22' }]}>
                    <Ionicons name="log-in-outline" size={22} color={theme.colors.primary} />
                  </View>
                  <Text style={[styles.drawerItemText, { color: theme.colors.primary }]}>{t('Log In')}</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={!!announcementMsg} animationType="fade" transparent onRequestClose={() => setAnnouncementMsg(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalIconBox}>
              <Ionicons name="information-circle" size={40} color={theme.colors.primary} />
            </View>
            <Text style={styles.modalMessage}>{t(announcementMsg || '')}</Text>
            <TouchableOpacity style={styles.modalButton} onPress={() => setAnnouncementMsg(null)}>
              <Text style={styles.modalButtonText}>{t('Got it')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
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
  menuBtn: {
    padding: 4,
  },
  menuIcon: {
    marginRight: 2,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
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
  drawerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', flexDirection: 'row', alignItems: 'center' },
  drawerContent: { 
    width: '75%', 
    maxWidth: 320, 
    backgroundColor: theme.colors.surface, 
    height: '85%', 
    paddingHorizontal: theme.spacing.md, 
    borderTopRightRadius: 30,
    borderBottomRightRadius: 30,
    ...theme.shadows.cardLarge 
  },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: theme.spacing.xl, gap: theme.spacing.md },
  drawerLogo: { width: 48, height: 48, resizeMode: 'contain' },
  drawerTitle: { ...theme.typography.heading3, flex: 1, color: theme.colors.primary },
  drawerMenu: { flex: 1, gap: theme.spacing.sm },
  drawerItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.sm, gap: theme.spacing.md },
  drawerIconBox: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  drawerItemText: { color: theme.colors.text, fontSize: 16, fontWeight: '600' },
  drawerDivider: { height: 1, backgroundColor: theme.colors.border, marginVertical: theme.spacing.md },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: theme.spacing.lg },
  modalContent: { width: '100%', maxWidth: 340, backgroundColor: theme.colors.surface, borderRadius: 16, padding: theme.spacing.xl, alignItems: 'center', ...theme.shadows.cardLarge },
  modalIconBox: { width: 60, height: 60, borderRadius: 30, backgroundColor: theme.colors.primary + '15', alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.md },
  modalMessage: { fontSize: 16, color: theme.colors.text, textAlign: 'center', marginBottom: theme.spacing.xl, lineHeight: 24, fontWeight: '500' },
  modalButton: { width: '100%', backgroundColor: theme.colors.primary, paddingVertical: 14, borderRadius: theme.borderRadius.full, alignItems: 'center' },
  modalButtonText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
}));
