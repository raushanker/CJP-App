import React, {  useRef } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Share, Dimensions, Image,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { makeStyles, useAppTheme, spacing } from '../../../core/theme';
import { Button, Header, QRCodeWrapper } from '../../../shared/components';

const { width } = Dimensions.get('window');
const CARD_WIDTH = Math.min(width - spacing.xl * 2, 360);

const MOCK_MEMBER = {
  name: 'Raushan Kumar',
  memberId: 'CJP-2K25A001',
  state: 'Bihar',
  district: 'Patna',
  profession: 'Software Engineer',
  memberSince: 'January 2025',
};

import { useAuthStore } from '../../../store/useAuthStore';
import { useTranslation } from '../../../core/i18n';

const MembershipCardScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();
  const { user } = useAuthStore();
  const { t } = useTranslation();

  if (!user) {
    return (
      <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
        <Header title={t("Membership Card")} showBack onBack={() => navigation.goBack()} />
        <Text style={{color: theme.colors.text, textAlign: 'center', marginTop: 50}}>{t('No member data found. Please log in.')}</Text>
      </SafeAreaView>
    );
  }

  const handleShare = async () => {
    const url = `https://play.google.com/store/apps/details?id=cockroachjantaparty.app`;
    await Share.share({
      message: `${t("I'm a proud member of Cockroach Janta Party (CJP)!")}\n${t('MEMBER ID')}: ${MOCK_MEMBER.memberId}\n\nJoin the youth revolution by downloading the CJP App today:\n${url}`,
      url: url,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header 
        title={t("Membership Card")} 
        showBack 
        onBack={() => navigation.goBack()}
        rightIcon="share-social-outline"
        rightAction={handleShare}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>{t('Your official CJP digital membership card')}</Text>

        {/* The Card */}
        <View style={styles.cardOuter}>
          <View style={styles.card}>
            {/* Card Header */}
            <View style={styles.cardBrand}>
              <Image source={require('../../../../assets/cjp-logo.png')} style={styles.cjpLogoImage} />
              <View style={styles.brandRight}>
                <Text style={styles.brandName}>{t('Cockroach Janta Party')}</Text>
                <Text style={styles.brandTagline}>{t('Voice of the Lazy & Unemployed')}</Text>
              </View>
            </View>

            {/* Divider */}
            <View style={styles.orangeStripe} />

            {/* Member Info */}
            <View style={styles.memberSection}>
              {/* Avatar */}
              <View style={styles.cardAvatar}>
                <Text style={styles.cardAvatarText}>RK</Text>
              </View>

              <Text style={styles.cardName}>{user.fullName}</Text>
              <Text style={styles.cardProfession}>{user.lazyStatus}</Text>

              <View style={styles.infoGrid}>
                <View style={styles.infoItem}>
                  <Text style={styles.infoLabel}>{t('MEMBER ID')}</Text>
                  <Text style={styles.infoValue}>{user.memberId}</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={styles.infoLabel}>{t('STATE')}</Text>
                  <Text style={styles.infoValue}>{user.state}</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={styles.infoLabel}>{t('DISTRICT')}</Text>
                  <Text style={styles.infoValue}>{user.district}</Text>
                </View>
                <View style={styles.infoItem}>
                  <Text style={styles.infoLabel}>{t('MEMBER SINCE')}</Text>
                  <Text style={styles.infoValue}>{user.memberSince}</Text>
                </View>
              </View>

              {/* QR Code */}
              <View style={styles.qrWrapper}>
                <QRCodeWrapper
                  value={JSON.stringify({
                    memberId: user.memberId,
                    email: user.email,
                    phone: user.mobileNumber,
                    name: user.fullName,
                    district: user.district,
                    state: user.state,
                    dob: user.dateOfBirth,
                    memberSince: user.memberSince
                  })}
                  size={110}
                  color={theme.colors.text}
                  backgroundColor="transparent"
                />
                <Text style={styles.qrLabel}>{t('Scan to verify membership')}</Text>
              </View>
            </View>

            {/* Card Footer */}
            <View style={styles.cardFooter}>
              <Text style={styles.footerText}>{t('Under development, not officially recognised')}</Text>
              <View style={styles.activeChip}>
                <View style={styles.activeDot} />
                <Text style={styles.activeText}>{t('ACTIVE')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <Button
            title={t("Share Card")}
            onPress={handleShare}
            variant="primary"
            icon="share-social-outline"
            size="lg"
          />
          <Button
            title={t("Download Card")}
            onPress={() => {
              import('react-native').then(({ Alert }) => {
                Alert.alert('Success', t('Membership card downloaded to your device.'));
              });
            }}
            variant="secondary"
            icon="download-outline"
            size="lg"
          />
        </View>

        {/* Info Note */}
        <View style={styles.noteCard}>
          <Ionicons name="information-circle-outline" size={18} color={theme.colors.textSecondary} />
          <Text style={styles.noteText}>
            {t('This is your official digital membership card. Present it at CJP events and use the QR code for verification.')}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  headerTitle: { ...theme.typography.heading3  },
  content: { padding: theme.spacing.lg, alignItems: 'center', paddingBottom: theme.spacing.xxl },
  subtitle: { color: theme.colors.textSecondary, fontSize: 14, marginBottom: theme.spacing.xl, textAlign: 'center' },

  // Card
  cardOuter: { ...theme.shadows.cardLarge, borderRadius: theme.borderRadius.xl, marginBottom: theme.spacing.xl },
  card: {
    width: CARD_WIDTH, backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.xl, borderWidth: 1, borderColor: theme.colors.border, overflow: 'hidden',
  },
  cardBrand: {
    flexDirection: 'row', alignItems: 'center', padding: theme.spacing.md, gap: theme.spacing.md,
    backgroundColor: '#111111',
  },
  cjpLogoImage: {
    width: 48,
    height: 48,
    resizeMode: 'contain',
    marginRight: theme.spacing.md,
  },
  cjpLogo: { color: theme.colors.primary, fontSize: 36, fontWeight: '900', letterSpacing: 2 },
  brandRight: { flex: 1 },
  brandName: { color: theme.colors.text, fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },
  brandTagline: { color: theme.colors.textSecondary, fontSize: 11, marginTop: 1 },
  orangeStripe: { height: 3, backgroundColor: theme.colors.primary },
  memberSection: { padding: theme.spacing.lg, alignItems: 'center' },
  cardAvatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: theme.colors.primary + '33', alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: theme.colors.primary, marginBottom: theme.spacing.md,
  },
  cardAvatarText: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 30 },
  cardName: { color: theme.colors.text, fontSize: 20, fontWeight: 'bold', marginBottom: 4 },
  cardProfession: { color: theme.colors.textSecondary, fontSize: 13, marginBottom: theme.spacing.md },
  infoGrid: {
    flexDirection: 'row', flexWrap: 'wrap', width: '100%',
    gap: theme.spacing.xs, marginBottom: theme.spacing.md,
  },
  infoItem: {
    width: '48%', backgroundColor: '#111111', borderRadius: theme.borderRadius.sm,
    padding: theme.spacing.sm,
  },
  infoLabel: { color: theme.colors.textSecondary, fontSize: 10, fontWeight: '700', letterSpacing: 1, marginBottom: 2 },
  infoValue: { color: theme.colors.text, fontSize: 13, fontWeight: '600' },
  qrWrapper: { alignItems: 'center', marginTop: theme.spacing.sm },
  qrLabel: { color: theme.colors.textSecondary, fontSize: 11, marginTop: theme.spacing.sm },
  cardFooter: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm,
    backgroundColor: '#111111', borderTopWidth: 1, borderTopColor: theme.colors.border,
  },
  footerText: { color: theme.colors.textSecondary, fontSize: 10, fontStyle: 'italic', maxWidth: '75%' },
  activeChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    backgroundColor: theme.colors.success + '22', borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.sm, paddingVertical: 3,
  },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.success },
  activeText: { color: theme.colors.success, fontSize: 10, fontWeight: '700', letterSpacing: 1 },

  // Actions
  actions: { width: '100%', gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  noteCard: {
    flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
    width: '100%',
  },
  noteText: { color: theme.colors.textSecondary, fontSize: 13, lineHeight: 18, flex: 1 },
}));

export default MembershipCardScreen;
