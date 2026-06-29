import React, {  useState } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, RefreshControl,
  Image, Dimensions,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { SkeletonLoader, TabSelector, ProgressBar, EmptyState } from '../../../shared/components';
import { useAuthStore } from '../../../store/useAuthStore';

const { width } = Dimensions.get('window');

const MOCK_PETITIONS = [
  { id: '1', title: 'Lower Voting Age to 18 for All Elections', description: 'Every citizen aged 18+ should have full voting rights in all elections across India.', signatures: 43750, target: 50000, isActive: true },
  { id: '2', title: 'Free Internet for Students Nationwide', description: 'Digital access is a right. We demand free internet for all enrolled students.', signatures: 28400, target: 35000, isActive: true },
  { id: '3', title: 'Mental Health Support in Every College', description: 'Mandatory counseling and mental health resources in every higher education institution.', signatures: 19200, target: 25000, isActive: true },
  { id: '4', title: 'Climate Action Now — Net Zero by 2040', description: 'India must commit to net-zero carbon emissions by 2040, not 2070.', signatures: 15600, target: 20000, isActive: true },
  { id: '5', title: 'Gender Pay Equity Legislation', description: 'Enforce strict penalties for companies paying women less than men for equal work.', signatures: 12300, target: 15000, isActive: true },
];

const PetitionsScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();
  const { isAuthenticated } = useAuthStore();
  const [activeTab, setActiveTab] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading] = useState(false);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  const filteredPetitions = activeTab === 'Signed'
    ? MOCK_PETITIONS.slice(0, 1)
    : MOCK_PETITIONS;

  const renderSkeleton = () => (
    <View style={styles.skeletonCard}>
      <SkeletonLoader width={width - theme.spacing.md * 2} height={20} borderRadius={4} style={{ marginBottom: theme.spacing.sm }} />
      <SkeletonLoader width={width - theme.spacing.md * 2 - 40} height={14} borderRadius={4} style={{ marginBottom: theme.spacing.xs }} />
      <SkeletonLoader width={width - theme.spacing.md * 2 - 80} height={14} borderRadius={4} style={{ marginBottom: theme.spacing.md }} />
      <SkeletonLoader width={width - theme.spacing.md * 2} height={6} borderRadius={3} />
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Petitions</Text>
        <TouchableOpacity
          style={styles.createBtn}
          onPress={() => {
            if (isAuthenticated) {
              navigation.navigate('CreatePetition');
            } else {
              navigation.navigate('Auth');
            }
          }}
        >
          <Ionicons name="add" size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <TabSelector
        tabs={['All', 'Active', 'Signed']}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        style={{ paddingHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm }}
      />

      {isLoading ? (
        <View style={styles.loadingContainer}>
          {[1, 2, 3].map(i => <View key={i}>{renderSkeleton()}</View>)}
        </View>
      ) : (
        <FlatList
          data={filteredPetitions}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
          ListEmptyComponent={
            <EmptyState
              icon="document-text-outline"
              title="No Petitions Yet"
              subtitle="Be the first to create a petition!"
              actionLabel="Create Petition"
              onAction={() => {
                if (isAuthenticated) {
                  navigation.navigate('CreatePetition');
                } else {
                  navigation.navigate('Auth');
                }
              }}
            />
          }
          renderItem={({ item }) => {
            const progress = item.signatures / item.target;
            return (
              <TouchableOpacity
                style={styles.petitionCard}
                onPress={() => navigation.navigate('PetitionDetail', { petitionId: item.id })}
                activeOpacity={0.85}
              >
                <View style={styles.cardHeader}>
                  <View style={[styles.statusDot, { backgroundColor: item.isActive ? theme.colors.success : theme.colors.textSecondary }]} />
                  <Text style={styles.statusText}>{item.isActive ? 'Active' : 'Closed'}</Text>
                </View>
                <Text style={styles.petitionTitle}>{item.title}</Text>
                <Text style={styles.petitionDesc} numberOfLines={2}>{item.description}</Text>
                <View style={styles.statsRow}>
                  <Text style={styles.signatureCount}>
                    <Text style={{ color: theme.colors.primary, fontWeight: '700' }}>
                      {item.signatures.toLocaleString()}
                    </Text>
                    <Text style={styles.signatureTarget}> / {item.target.toLocaleString()} signatures</Text>
                  </Text>
                  <Text style={styles.progressPct}>{Math.round(progress * 100)}%</Text>
                </View>
                <ProgressBar progress={progress} height={6} style={styles.progressBar} />
                <TouchableOpacity
                  style={styles.signBtn}
                  onPress={() => navigation.navigate('PetitionDetail', { petitionId: item.id })}
                >
                  <Text style={styles.signBtnText}>Sign Now</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          if (isAuthenticated) {
            navigation.navigate('CreatePetition');
          } else {
            navigation.navigate('Auth');
          }
        }}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};




const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.colors.border,
  },
  title: { ...theme.typography.heading2, fontSize: 22 },
  createBtn: { padding: theme.spacing.xs },
  listContent: { padding: theme.spacing.md, paddingBottom: 100, gap: theme.spacing.md },
  loadingContainer: { padding: theme.spacing.md, gap: theme.spacing.md },
  skeletonCard: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
  },
  petitionCard: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.sm },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: theme.colors.textSecondary, fontSize: 12, fontWeight: '500' },
  petitionTitle: { color: theme.colors.text, fontWeight: '700', fontSize: 16, marginBottom: theme.spacing.xs },
  petitionDesc: { color: theme.colors.textSecondary, fontSize: 13, lineHeight: 18, marginBottom: theme.spacing.md },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.xs },
  signatureCount: { color: theme.colors.textSecondary, fontSize: 13 },
  signatureTarget: { color: theme.colors.textSecondary },
  progressPct: { color: theme.colors.primary, fontSize: 12, fontWeight: '700' },
  progressBar: { marginBottom: theme.spacing.md },
  signBtn: {
    borderWidth: 1, borderColor: theme.colors.primary, borderRadius: theme.borderRadius.md,
    paddingVertical: theme.spacing.sm, alignItems: 'center',
  },
  signBtnText: { color: theme.colors.primary, fontWeight: '700', fontSize: 14 },
  fab: {
    position: 'absolute', bottom: 24, right: 24,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: theme.colors.primary, alignItems: 'center', justifyContent: 'center',
    shadowColor: theme.colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8, elevation: 8,
  },
}));

export default PetitionsScreen;
