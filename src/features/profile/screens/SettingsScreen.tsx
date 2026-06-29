import React, {  useState } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert, Linking, Platform, Modal, TouchableWithoutFeedback
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { useAuthStore } from '../../../store/useAuthStore';
import { useThemeStore, ThemePreference } from '../../../store/useThemeStore';
import { useLanguageStore, LanguageCode } from '../../../store/useLanguageStore';
import { usePreferencesStore } from '../../../store/usePreferencesStore';
import { Header } from '../../../shared/components';
import { useTranslation } from '../../../core/i18n';

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  label: string;
  value?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  destructive?: boolean;
}

const SettingRow: React.FC<SettingRowProps> = ({ icon, iconColor, label, value, onPress, rightElement, destructive }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  return (
    <TouchableOpacity style={styles.settingRow} onPress={onPress} disabled={!onPress && !rightElement} activeOpacity={0.7}>
    <View style={[styles.settingIcon, { backgroundColor: (iconColor || theme.colors.primary) + '22' }]}>
      <Ionicons name={icon} size={18} color={iconColor || theme.colors.primary} />
    </View>
    <View style={styles.settingLabel}>
      <Text style={[styles.settingLabelText, destructive && { color: theme.colors.error }]}>{label}</Text>
      {value && <Text style={styles.settingValue}>{value}</Text>}
    </View>
    {rightElement ?? (onPress && <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />)}
  </TouchableOpacity>
  );
};

const SettingsScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();
  const { logout, isAuthenticated, user } = useAuthStore();
  const { themePreference, setThemePreference } = useThemeStore();
  const { language, setLanguage } = useLanguageStore();
  const { showChatBubble, setShowChatBubble } = usePreferencesStore();
  const { t } = useTranslation();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  const handleSupportEmail = () => {
    Linking.openURL('mailto:tech.cockroach@gmail.com?subject=App%20Support');
  };

  const handleChangeTheme = () => {
    setShowThemeModal(true);
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to log out?')) {
        logout();
      }
    } else {
      Alert.alert(
        'Logout',
        'Are you sure you want to log out?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Logout', style: 'destructive', onPress: () => logout() },
        ]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header title={t('Settings')} showBack onBack={() => navigation.goBack()} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Account */}
        <Text style={styles.sectionTitle}>{t('Account')}</Text>
        <View style={styles.sectionCard}>
          {isAuthenticated && user ? (
            <>
              <SettingRow
                icon="person-circle-outline"
                label={t('Edit Profile')}
                onPress={() => navigation.navigate('EditProfile')}
              />
              <SettingRow
                icon="card-outline"
                label={t('Membership Card')}
                onPress={() => navigation.navigate('MemberCard')}
              />
              <View style={styles.divider} />
              <SettingRow
                icon="checkmark-circle"
                iconColor="#3B82F6"
                label={t('Apply for verified badge')}
                onPress={() => {
                  Alert.alert(t('Under Process'), t('This feature is under process, we will update later.'));
                }}
              />
            </>
          ) : (
            <SettingRow
              icon="log-in-outline"
              iconColor={theme.colors.primary}
              label={t('Login / Register')}
              onPress={() => navigation.navigate('Auth')}
            />
          )}
        </View>

        {/* App Settings */}
        <Text style={styles.sectionTitle}>{t('App Settings')}</Text>
        <View style={styles.sectionCard}>
          <SettingRow
            icon="notifications-outline"
            label={t('Push Notifications')}
            rightElement={
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                thumbColor="#fff"
              />
            }
          />
          <View style={styles.divider} />
          <SettingRow
            icon={themePreference === 'dark' ? 'moon-outline' : (themePreference === 'light' ? 'sunny-outline' : 'phone-portrait-outline')}
            iconColor="#8B5CF6"
            label={t('App Theme')}
            value={themePreference.charAt(0).toUpperCase() + themePreference.slice(1)}
            onPress={handleChangeTheme}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="language-outline"
            iconColor="#3B82F6"
            label={t('Language')}
            value={language === 'hi' ? 'Hindi (हिंदी)' : 'English (UK)'}
            onPress={() => setShowLanguageModal(true)}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="chatbubbles-outline"
            iconColor="#8B5CF6"
            label={t('Chat Bubble on Feed')}
            rightElement={
              <Switch 
                value={showChatBubble} 
                onValueChange={setShowChatBubble}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              />
            }
          />
        </View>

        {/* Support */}
        <Text style={styles.sectionTitle}>{t('Support')}</Text>
        <View style={styles.sectionCard}>
          <SettingRow
            icon="help-buoy-outline"
            iconColor="#F59E0B"
            label={t('Help Center')}
            onPress={() => navigation.navigate('HelpCenter')}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="shield-outline"
            iconColor="#3B82F6"
            label={t('Privacy Policy')}
            onPress={() => navigation.navigate('PrivacyPolicy')}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="document-text-outline"
            iconColor="#9CA3AF"
            label={t('Terms of Service')}
            onPress={() => navigation.navigate('TermsAndConditions')}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="star-outline"
            iconColor="#F59E0B"
            label={t('Rate the App')}
            onPress={() => Linking.openURL('market://details?id=cockroachjantaparty.app').catch(() => Linking.openURL('https://play.google.com/store/apps/details?id=cockroachjantaparty.app'))}
          />
          <View style={styles.divider} />
          <SettingRow
            icon="bug-outline"
            iconColor="#FF4444"
            label={t('Report a Bug')}
            onPress={() => Linking.openURL('mailto:tech.cockroach@gmail.com?subject=Bug%20Report:%20CJP%20App&body=Hi%20CJP%20Tech%20Team,%0A%0AI%20would%20like%20to%20report%20a%20bug%20in%20the%20app.%0A%0A---%0AApp%20Version:%201.0.0%0A---%0A%0ABug%20Description:%0A')}
          />
        </View>

        {/* Admin Panel — only visible to admins */}
        {isAuthenticated && user?.isAdmin && (
          <>
            <Text style={styles.sectionTitle}>🛡️ Admin</Text>
            <View style={styles.sectionCard}>

              <SettingRow
                icon="speedometer-outline"
                iconColor="#8B5CF6"
                label="Admin Dashboard"
                value="Stats & management"
                onPress={() => navigation.navigate('AdminDashboard')}
              />
            </View>
          </>
        )}

        {/* Danger Zone */}
        {isAuthenticated && (
          <>
            <Text style={styles.sectionTitle}>{t('Account Actions')}</Text>
            <View style={styles.sectionCard}>
              <SettingRow
                icon="log-out-outline"
                iconColor={theme.colors.error}
                label={t('Logout')}
                onPress={handleLogout}
                destructive
              />
            </View>
          </>
        )}

        {/* App Version */}
        <View style={styles.versionContainer}>
          <Text style={styles.appName}>Cockroach Janta Party</Text>
          <Text style={styles.version}>Version 1.0.0 · cockroachjantaparty.com</Text>
          <Text style={styles.copyright}>© 2026 CJP. All rights reserved.</Text>
        </View>
      </ScrollView>

      {/* Theme Selection Modal */}
      <Modal visible={showThemeModal} transparent animationType="fade" onRequestClose={() => setShowThemeModal(false)}>
        <TouchableWithoutFeedback onPress={() => setShowThemeModal(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{t('App Theme')}</Text>
                  <TouchableOpacity onPress={() => setShowThemeModal(false)} style={styles.closeButton}>
                    <Ionicons name="close" size={24} color={theme.colors.text} />
                  </TouchableOpacity>
                </View>
                <View style={styles.modalBody}>
                  {(['light', 'dark', 'system'] as ThemePreference[]).map((pref) => (
                    <TouchableOpacity key={pref} style={styles.modalOption} onPress={() => { setThemePreference(pref); setShowThemeModal(false); }}>
                      <Text style={[styles.modalOptionText, themePreference === pref && styles.modalOptionTextActive]}>
                        {pref.charAt(0).toUpperCase() + pref.slice(1)}
                      </Text>
                      {themePreference === pref && <Ionicons name="checkmark" size={20} color={theme.colors.primary} />}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* Language Selection Modal */}
      <Modal visible={showLanguageModal} transparent animationType="fade" onRequestClose={() => setShowLanguageModal(false)}>
        <TouchableWithoutFeedback onPress={() => setShowLanguageModal(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{t('Language')}</Text>
                  <TouchableOpacity onPress={() => setShowLanguageModal(false)} style={styles.closeButton}>
                    <Ionicons name="close" size={24} color={theme.colors.text} />
                  </TouchableOpacity>
                </View>
                <View style={styles.modalBody}>
                  {[
                    { code: 'en', label: 'English (UK)' },
                    { code: 'hi', label: 'Hindi (हिंदी)' }
                  ].map((lang) => (
                    <TouchableOpacity key={lang.code} style={styles.modalOption} onPress={() => { setLanguage(lang.code as LanguageCode); setShowLanguageModal(false); }}>
                      <Text style={[styles.modalOptionText, language === lang.code && styles.modalOptionTextActive]}>
                        {lang.label}
                      </Text>
                      {language === lang.code && <Ionicons name="checkmark" size={20} color={theme.colors.primary} />}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xxl },
  sectionTitle: {
    color: theme.colors.textSecondary, fontSize: 12, fontWeight: '700',
    letterSpacing: 1, textTransform: 'uppercase', marginBottom: theme.spacing.sm, marginTop: theme.spacing.lg,
  },
  sectionCard: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    borderWidth: 1, borderColor: theme.colors.border, overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row', alignItems: 'center', padding: theme.spacing.md, gap: theme.spacing.md,
  },
  settingIcon: { width: 36, height: 36, borderRadius: theme.borderRadius.sm, alignItems: 'center', justifyContent: 'center' },
  settingLabel: { flex: 1 },
  settingLabelText: { color: theme.colors.text, fontSize: 15, fontWeight: '500' },
  settingValue: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 2 },
  divider: { height: 1, backgroundColor: theme.colors.border, marginLeft: theme.spacing.md + 36 + theme.spacing.md },
  alwaysOnBadge: {
    backgroundColor: theme.colors.success + '22', borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.sm, paddingVertical: 2,
  },
  alwaysOnText: { color: theme.colors.success, fontSize: 11, fontWeight: '700' },
  versionContainer: { alignItems: 'center', marginTop: theme.spacing.xxl, gap: theme.spacing.xs },
  appName: { color: theme.colors.text, fontSize: 14, fontWeight: '700' },
  version: { color: theme.colors.textSecondary, fontSize: 13 },
  copyright: { color: theme.colors.textSecondary, fontSize: 12 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: theme.spacing.xl },
  modalContent: { backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg, width: '100%', maxWidth: 340, padding: theme.spacing.xl, ...theme.shadows.cardLarge },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.md },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: theme.colors.text },
  closeButton: { padding: 4 },
  modalBody: { gap: theme.spacing.xs },
  modalOption: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.sm, borderRadius: theme.borderRadius.md, backgroundColor: theme.colors.background },
  modalOptionText: { fontSize: 16, color: theme.colors.text },
  modalOptionTextActive: { color: theme.colors.primary, fontWeight: '600' },
}));

export default SettingsScreen;
