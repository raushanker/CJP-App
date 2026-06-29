import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Pressable, Linking } from 'react-native';
import { SafeAreaView, AppHeader } from '../../../shared/components';
import { Ionicons, FontAwesome5 } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { useTranslation } from '../../../core/i18n';
import { showToast } from '../../../shared/components/Toast';

const AboutScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  const { t } = useTranslation();

  const handleLongPressCopy = async (text: string, label: string) => {
    await Clipboard.setStringAsync(text);
    showToast(`${label} copied to clipboard`, 'success');
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      {/* Header */}
      <AppHeader title={t('About CJP')} showBack />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Banner Section */}
        <View style={styles.bannerContainer}>
          <Image 
            source={require('../../../../assets/cjp-logo.png')} 
            style={styles.logo} 
          />
          <Text style={styles.title}>{t('COCKROACH JANTA PARTY')}</Text>
          <Text style={styles.subtitleHindi}>कॉकरोच जनता पार्टी</Text>
          <Text style={styles.established}>{t('EST. 2026')}</Text>
        </View>

        {/* Content Section */}
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            {t('Cockroach Janta Party (CJP) is a movement for the Gen Z, by the Gen Z. We are dedicated to bringing transparency, resilience, and true democracy to the people. Just like a cockroach survives every catastrophe, our resolve to bring change is indestructible!')}
          </Text>
          <View style={styles.divider} />
          <Text style={styles.infoSubtitle}>{t('Our Vision')}</Text>
          <Text style={styles.infoText}>
            {t('To empower the youth and reshape the future of politics with bold ideas, digital innovation, and relentless ground action.')}
          </Text>
          <View style={styles.divider} />
          
          <Text style={styles.infoSubtitle}>{t('Verified Reference')}</Text>
          <TouchableOpacity 
            style={[styles.wikiButton, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}
            onPress={() => navigation.navigate('WebViewBrowser', { url: 'https://en.wikipedia.org/wiki/Cockroach_Janta_Party', title: 'Wikipedia' })}
            onLongPress={() => handleLongPressCopy('https://en.wikipedia.org/wiki/Cockroach_Janta_Party', 'Wikipedia link')}
            delayLongPress={300}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <FontAwesome5 name="wikipedia-w" size={20} color={theme.colors.surface} />
              <Text style={styles.wikiButtonText}>{t('About CJP on Wikipedia')}</Text>
            </View>
            <Ionicons name="open-outline" size={20} color={theme.colors.surface} />
          </TouchableOpacity>

          <View style={styles.divider} />
          
          <Text style={styles.infoSubtitle}>{t('Connect with CJP')}</Text>
          <View style={styles.socialRow}>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://x.com/Cockroachisback')}
              onLongPress={() => handleLongPressCopy('https://x.com/Cockroachisback', 'X/Twitter link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-twitter" size={30} color={theme.colors.text} style={styles.socialIcon} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://www.reddit.com/r/CockroachJantaParty09/')}
              onLongPress={() => handleLongPressCopy('https://www.reddit.com/r/CockroachJantaParty09/', 'Reddit link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-reddit" size={30} color="#FF5700" style={styles.socialIcon} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://www.facebook.com/profile.php?id=61590017357770')}
              onLongPress={() => handleLongPressCopy('https://www.facebook.com/profile.php?id=61590017357770', 'Facebook link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-facebook" size={30} color="#1877F2" style={styles.socialIcon} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://discord.gg/cockroach')}
              onLongPress={() => handleLongPressCopy('https://discord.gg/cockroach', 'Discord link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-discord" size={30} color="#5865F2" style={styles.socialIcon} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://whatsapp.com/channel/0029VbBqF7S5fM5Rf1mRV540')}
              onLongPress={() => handleLongPressCopy('https://whatsapp.com/channel/0029VbBqF7S5fM5Rf1mRV540', 'WhatsApp link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-whatsapp" size={30} color="#25D366" style={styles.socialIcon} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://www.linkedin.com/company/cockroachjantaparty-app/')}
              onLongPress={() => handleLongPressCopy('https://www.linkedin.com/company/cockroachjantaparty-app/', 'LinkedIn link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-linkedin" size={30} color="#0A66C2" style={styles.socialIcon} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://www.instagram.com/cockroachjantaparty/')}
              onLongPress={() => handleLongPressCopy('https://www.instagram.com/cockroachjantaparty/', 'Instagram link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-instagram" size={30} color="#E1306C" style={styles.socialIcon} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://t.me/thecockroachchannel')}
              onLongPress={() => handleLongPressCopy('https://t.me/thecockroachchannel', 'Telegram link')}
              delayLongPress={300}
            >
              <Ionicons name="paper-plane" size={30} color="#0088cc" style={styles.socialIcon} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://www.youtube.com/@cockroachrevolution2029')}
              onLongPress={() => handleLongPressCopy('https://www.youtube.com/@cockroachrevolution2029', 'YouTube link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-youtube" size={30} color="#FF0000" style={styles.socialIcon} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.divider} />
          
          <Text style={styles.infoSubtitle}>{t('Follow the Founder')}</Text>
          <View style={styles.socialRow}>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://x.com/abhijeet_dipke')}
              onLongPress={() => handleLongPressCopy('https://x.com/abhijeet_dipke', 'X/Twitter link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-twitter" size={30} color={theme.colors.text} style={styles.socialIcon} />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={() => Linking.openURL('https://www.instagram.com/abhijeetdipke/')}
              onLongPress={() => handleLongPressCopy('https://www.instagram.com/abhijeetdipke/', 'Instagram link')}
              delayLongPress={300}
            >
              <Ionicons name="logo-instagram" size={30} color="#E1306C" style={styles.socialIcon} />
            </TouchableOpacity>
          </View>

          <Text style={styles.disclaimerText}>
            {t('*Disclaimer: Social media links may change or update over time. Please refer to our official website (cockroachjantaparty.org) for the most up-to-date information.')}
          </Text>

          <View style={styles.divider} />
          <Text style={styles.infoSubtitle}>{t('Contact Us')}</Text>

          <Text style={[styles.infoText, { marginTop: 8, marginBottom: 4 }]}>{t('Official Inquiry:')}</Text>
          <TouchableOpacity 
            style={[styles.contactRow, { marginTop: 0 }]}
            onPress={() => Linking.openURL('mailto:contact@cockroachjantaparty.org')}
            onLongPress={() => handleLongPressCopy('contact@cockroachjantaparty.org', 'Email')}
            delayLongPress={300}
          >
            <Ionicons name="mail-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.contactText}>contact@cockroachjantaparty.org</Text>
          </TouchableOpacity>

          <Text style={[styles.infoText, { marginTop: 12, marginBottom: 4 }]}>{t('App Support:')}</Text>
          <TouchableOpacity 
            style={[styles.contactRow, { marginTop: 0 }]}
            onPress={() => Linking.openURL('mailto:tech.cockroach@gmail.com')}
            onLongPress={() => handleLongPressCopy('tech.cockroach@gmail.com', 'Email')}
            delayLongPress={300}
          >
            <Ionicons name="bug-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.contactText}>tech.cockroach@gmail.com</Text>
          </TouchableOpacity>

          <Text style={[styles.infoText, { marginTop: 12, marginBottom: 4 }]}>{t('Website:')}</Text>
          <TouchableOpacity 
            style={[styles.contactRow, { marginTop: 0 }]}
            onPress={() => Linking.openURL('https://cockroachjantaparty.org')}
            onLongPress={() => handleLongPressCopy('https://cockroachjantaparty.org', 'Website link')}
            delayLongPress={300}
          >
            <Ionicons name="globe-outline" size={18} color={theme.colors.primary} />
            <Text style={styles.contactText}>cockroachjantaparty.org</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>Version 1.0.0</Text>
      </ScrollView>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.primary,
  },
  backButton: {
    padding: 4,
    width: 40,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  content: {
    padding: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
  },
  bannerContainer: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xl,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
    ...theme.shadows.card,
  },
  logo: {
    width: 80,
    height: 80,
    resizeMode: 'contain',
    marginBottom: theme.spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: theme.colors.text,
    textAlign: 'center',
    letterSpacing: 1,
  },
  subtitleHindi: {
    fontSize: 20,
    fontWeight: '600',
    color: '#B45309', // A nice brownish orange color similar to the banner text
    textAlign: 'center',
    marginTop: 4,
  },
  established: {
    fontSize: 16,
    fontWeight: '700',
    color: '#B45309',
    textAlign: 'center',
    marginTop: 8,
    letterSpacing: 2,
  },
  infoCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  infoText: {
    fontSize: 15,
    color: theme.colors.textSecondary,
    lineHeight: 24,
  },
  infoSubtitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.lg,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  contactText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  socialRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.lg,
    marginTop: theme.spacing.sm,
    justifyContent: 'center',
  },
  socialIcon: {
    margin: 4,
  },
  wikiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.text,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    borderRadius: theme.borderRadius.md,
    marginTop: theme.spacing.xs,
    justifyContent: 'center',
    gap: 8,
  },
  wikiButtonText: {
    color: theme.colors.surface,
    fontSize: 16,
    fontWeight: '600',
  },
  version: {
    textAlign: 'center',
    marginTop: theme.spacing.xl,
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
  disclaimerText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: theme.spacing.md,
    fontStyle: 'italic',
    lineHeight: 16,
  },
}));

export default AboutScreen;
