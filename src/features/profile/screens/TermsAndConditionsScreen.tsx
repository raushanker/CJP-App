import React from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import { ScrollView, Text, StyleSheet, View, Linking } from 'react-native';

import { useNavigation } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Header } from '../../../shared/components';
import { useTranslation } from '../../../core/i18n';
import { useLanguageStore } from '../../../store/useLanguageStore';

const TermsAndConditionsScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  const storeLanguage = useLanguageStore(state => state.language);
  const [localLang, setLocalLang] = React.useState<'en' | 'hi'>(storeLanguage);
  const { t } = useTranslation(localLang);

  const toggleLanguage = () => {
    setLocalLang(localLang === 'en' ? 'hi' : 'en');
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header 
        title={t("Terms & Conditions")} 
        showBack 
        onBack={() => navigation.goBack()} 
        rightIcon="language-outline"
        rightAction={toggleLanguage}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>{t("Terms of Service")}</Text>
        <Text style={styles.lastUpdated}>{t("Last Updated: May 2026")}</Text>

        <View style={styles.disclaimerBox}>
          <Text style={styles.disclaimerTitle}>{t("IMPORTANT SECURITY DISCLAIMER")}</Text>
          <Text style={styles.disclaimerText}>
            {t("Never share OTP, passwords, phone numbers, bank details, home address, pincode, or any other confidential information within the app or with anyone claiming to represent CJP. If you share such information, you are solely responsible for any consequences. This app is designed strictly for community support, events, and campaigns.")}
          </Text>
        </View>

        <Text style={styles.sectionTitle}>{t("1. Acceptance of Terms")}</Text>
        <Text style={styles.paragraph}>
          {t("terms_p1")}
        </Text>

        <Text style={styles.sectionTitle}>{t("2. Membership & Eligibility")}</Text>
        <Text style={styles.paragraph}>
          {t("terms_p2")}
        </Text>

        <Text style={styles.sectionTitle}>{t("3. Code of Conduct")}</Text>
        <Text style={styles.paragraph}>
          {t("terms_p3")}
        </Text>

        <Text style={styles.sectionTitle}>{t("4. User Generated Content")}</Text>
        <Text style={styles.paragraph}>
          {t("terms_p4")}
        </Text>

        <Text style={styles.sectionTitle}>{t("5. Intellectual Property")}</Text>
        <Text style={styles.paragraph}>
          {t("terms_p5")}
        </Text>

        <Text style={styles.sectionTitle}>{t("6. Limitation of Liability")}</Text>
        <Text style={styles.paragraph}>
          {t("terms_p6")}
        </Text>

        <Text style={styles.sectionTitle}>{t("7. Contact & Support")}</Text>
        <Text style={styles.paragraph}>
          {t("If you have any questions about these Terms, encounter any issues, notice child data concerns, or find any mistakes, please email us immediately at ")}
          <Text style={styles.linkText} onPress={() => Linking.openURL('mailto:tech.cockroach@gmail.com')}>tech.cockroach@gmail.com</Text>
          {t(". We aim to respond within 4-6 working days and will do our best to help resolve your issue.")}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.xl, paddingBottom: theme.spacing.xxl * 2 },
  heading: { fontSize: 24, fontWeight: 'bold', color: theme.colors.text, marginBottom: theme.spacing.xs },
  lastUpdated: { fontSize: 13, color: theme.colors.textSecondary, marginBottom: theme.spacing.lg },
  disclaimerBox: {
    backgroundColor: theme.colors.primary + '15',
    borderWidth: 1,
    borderColor: theme.colors.primary,
    padding: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    marginBottom: theme.spacing.xl,
  },
  disclaimerTitle: { fontSize: 14, fontWeight: 'bold', color: theme.colors.primary, marginBottom: theme.spacing.xs },
  disclaimerText: { fontSize: 14, color: theme.colors.text, lineHeight: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: theme.colors.text, marginTop: theme.spacing.md, marginBottom: theme.spacing.sm },
  paragraph: { fontSize: 15, color: theme.colors.textSecondary, lineHeight: 24, marginBottom: theme.spacing.md },
  linkText: { color: theme.colors.primary, textDecorationLine: 'underline' },
}));

export default TermsAndConditionsScreen;
