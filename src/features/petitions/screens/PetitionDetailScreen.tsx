import React, {  useState, useRef, useEffect } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  Animated, Share, Alert, Dimensions,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Input, Button, ProgressBar, Header } from '../../../shared/components';

const { width } = Dimensions.get('window');

const MOCK_PETITION = {
  id: '1',
  title: 'Lower Voting Age to 18 for All Elections',
  description: `Every citizen aged 18 and above should have full voting rights in all elections across India — from gram panchayat to the Lok Sabha.

Currently, while 18-year-olds can vote in general elections, many local elections have higher age requirements. This is inconsistent and denies young people their rightful democratic voice.

We demand uniform voting rights at 18 across all election categories. Gen Z is ready to shape India's future — let us vote!`,
  signatures: 43750,
  target: 50000,
  createdAt: '2025-01-15',
};

const MOCK_SIGNERS = [
  { name: 'Arjun Sharma', state: 'Delhi', time: '2m ago' },
  { name: 'Priya Patel', state: 'Gujarat', time: '5m ago' },
  { name: 'Rahul Verma', state: 'UP', time: '8m ago' },
  { name: 'Sneha Reddy', state: 'Telangana', time: '12m ago' },
  { name: 'Kiran Nair', state: 'Kerala', time: '15m ago' },
  { name: 'Amit Singh', state: 'Bihar', time: '20m ago' },
  { name: 'Divya Mehta', state: 'Maharashtra', time: '25m ago' },
  { name: 'Rohit Kumar', state: 'Rajasthan', time: '30m ago' },
];

const PetitionDetailScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();
  const [hasSigned, setHasSigned] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const countAnim = useRef(new Animated.Value(MOCK_PETITION.signatures)).current;
  const displayCount = useRef(MOCK_PETITION.signatures);

  const progress = MOCK_PETITION.signatures / MOCK_PETITION.target;

  const handleSign = () => {
    if (!name || !mobile || !state || !district) {
      Alert.alert('Missing Info', 'Please fill in all fields to sign the petition.');
      return;
    }
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setHasSigned(true);
      displayCount.current = MOCK_PETITION.signatures + 1;
    }, 1500);
  };

  const handleShare = async () => {
    const url = `https://play.google.com/store/apps/details?id=cockroachjantaparty.app`;
    await Share.share({
      message: `I just signed the CJP petition: "${MOCK_PETITION.title}". Join me! ${MOCK_PETITION.signatures.toLocaleString()} have signed.\n\nSign on the CJP App:\n${url}`,
      url: url,
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header 
        title="Petition" 
        showBack 
        onBack={() => navigation.goBack()}
        rightAction={handleShare}
        rightIcon="share-social-outline"
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Title */}
        <Text style={styles.title}>{MOCK_PETITION.title}</Text>

        {/* Signature Stats */}
        <View style={styles.statsCard}>
          <View style={styles.statsRow}>
            <View>
              <Text style={styles.sigCount}>
                {(hasSigned ? displayCount.current : MOCK_PETITION.signatures).toLocaleString()}
              </Text>
              <Text style={styles.sigLabel}>signatures</Text>
            </View>
            <View style={styles.statsDivider} />
            <View>
              <Text style={styles.sigTarget}>{MOCK_PETITION.target.toLocaleString()}</Text>
              <Text style={styles.sigLabel}>goal</Text>
            </View>
            <View style={styles.statsDivider} />
            <View>
              <Text style={styles.sigPct}>{Math.round(progress * 100)}%</Text>
              <Text style={styles.sigLabel}>achieved</Text>
            </View>
          </View>
          <ProgressBar progress={progress} height={8} style={{ marginTop: theme.spacing.md }} />
        </View>

        {/* Description */}
        <Text style={styles.sectionLabel}>About this Petition</Text>
        <Text style={styles.description}>{MOCK_PETITION.description}</Text>

        {/* Sign Section */}
        {hasSigned ? (
          <View style={styles.signedConfirm}>
            <View style={styles.signedIcon}>
              <Ionicons name="checkmark-circle" size={48} color={theme.colors.success} />
            </View>
            <Text style={styles.signedTitle}>Thank You for Signing!</Text>
            <Text style={styles.signedSubtitle}>Your voice matters. Share this petition to make a bigger impact.</Text>
            <Button title="Share Petition" onPress={handleShare} variant="primary" style={{ marginTop: theme.spacing.md }} />
          </View>
        ) : (
          <View style={styles.signForm}>
            <Text style={styles.sectionLabel}>Sign This Petition</Text>
            <Input
              label="Full Name"
              value={name}
              onChangeText={setName}
              placeholder="Enter your full name"
              icon="person-outline"
            />
            <Input
              label="Mobile Number"
              value={mobile}
              onChangeText={setMobile}
              placeholder="10-digit mobile number"
              icon="call-outline"
            />
            <Input
              label="State"
              value={state}
              onChangeText={setState}
              placeholder="Your state"
              icon="map-outline"
            />
            <Input
              label="District"
              value={district}
              onChangeText={setDistrict}
              placeholder="Your district"
              icon="location-outline"
            />
            <Button
              title={isSubmitting ? 'Signing...' : 'Sign Petition'}
              onPress={handleSign}
              variant="primary"
              loading={isSubmitting}
              style={{ marginTop: theme.spacing.sm }}
            />
            <Text style={styles.disclaimer}>
              By signing, you agree to CJP's Terms of Service and Privacy Policy.
            </Text>
          </View>
        )}

        {/* Recent Signers */}
        <Text style={styles.sectionLabel}>Recent Signers</Text>
        {MOCK_SIGNERS.map((signer, idx) => (
          <View key={idx} style={styles.signerItem}>
            <View style={styles.signerAvatar}>
              <Text style={styles.signerAvatarText}>{signer.name[0]}</Text>
            </View>
            <View style={styles.signerInfo}>
              <Text style={styles.signerName}>{signer.name}</Text>
              <Text style={styles.signerMeta}>{signer.state} · {signer.time}</Text>
            </View>
            <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  headerTitle: { ...theme.typography.heading3, flex: 1  },
  shareBtn: { padding: theme.spacing.xs },
  content: { padding: theme.spacing.md, paddingBottom: theme.spacing.xxl },
  title: { ...theme.typography.heading2, fontSize: 22, marginBottom: theme.spacing.md },
  statsCard: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md, marginBottom: theme.spacing.lg,
  },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' },
  statsDivider: { width: 1, height: 40, backgroundColor: theme.colors.border },
  sigCount: { color: theme.colors.primary, fontSize: 28, fontWeight: 'bold', textAlign: 'center' },
  sigTarget: { color: theme.colors.text, fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  sigPct: { color: theme.colors.success, fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  sigLabel: { color: theme.colors.textSecondary, fontSize: 12, textAlign: 'center', marginTop: 2 },
  sectionLabel: { color: theme.colors.text, fontSize: 16, fontWeight: '700', marginTop: theme.spacing.lg, marginBottom: theme.spacing.sm },
  description: { color: theme.colors.textSecondary, fontSize: 14, lineHeight: 22 },
  signForm: { marginTop: theme.spacing.sm, gap: theme.spacing.sm },
  disclaimer: { color: theme.colors.textSecondary, fontSize: 12, textAlign: 'center', marginTop: theme.spacing.sm },
  signedConfirm: { alignItems: 'center', padding: theme.spacing.xl, gap: theme.spacing.sm },
  signedIcon: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: theme.colors.success + '22', alignItems: 'center', justifyContent: 'center',
  },
  signedTitle: { color: theme.colors.text, fontSize: 20, fontWeight: 'bold' },
  signedSubtitle: { color: theme.colors.textSecondary, fontSize: 14, textAlign: 'center' },
  signerItem: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border, gap: theme.spacing.md,
  },
  signerAvatar: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: theme.colors.primary + '33', alignItems: 'center', justifyContent: 'center',
  },
  signerAvatarText: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 14 },
  signerInfo: { flex: 1 },
  signerName: { color: theme.colors.text, fontSize: 14, fontWeight: '600' },
  signerMeta: { color: theme.colors.textSecondary, fontSize: 12 },
}));

export default PetitionDetailScreen;
