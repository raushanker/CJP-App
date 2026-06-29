import React, {  useState } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, FlatList, RefreshControl,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';

const VOLUNTEER_CATEGORIES = [
  { label: 'Digital Warrior', icon: 'flash' as const, color: '#FF6B2C', desc: 'Spread CJP message online' },
  { label: 'Content Creator', icon: 'brush' as const, color: '#8B5CF6', desc: 'Create videos & posts' },
  { label: 'Influencer', icon: 'trending-up' as const, color: '#EC4899', desc: 'Grow our social reach' },
  { label: 'Web Developer', icon: 'code-slash' as const, color: '#3B82F6', desc: 'Build digital tools' },
  { label: 'Local Coordinator', icon: 'location' as const, color: '#22C55E', desc: 'Organize local events' },
  { label: 'Event Volunteer', icon: 'people' as const, color: '#F59E0B', desc: 'Support CJP events' },
];

const MOCK_TASKS = [
  { id: '1', title: 'Share the Youth Summit post', category: 'Digital Warrior', status: 'pending', points: 50 },
  { id: '2', title: 'Create a 30-sec reel about CJP', category: 'Content Creator', status: 'in_progress', points: 100 },
  { id: '3', title: 'Register 10 members in your area', category: 'Local Coordinator', status: 'pending', points: 200 },
];

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  pending: { label: 'Pending', color: '#F59E0B', bg: '#F59E0B22' },
  in_progress: { label: 'In Progress', color: '#3B82F6', bg: '#3B82F622' },
  completed: { label: 'Completed', color: '#22C55E', bg: '#22C55E22' },
};

const VolunteerScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();
  const [refreshing, setRefreshing] = useState(false);
  const [joinedCategories, setJoinedCategories] = useState<string[]>([]);

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  const toggleJoin = (label: string) => {
    setJoinedCategories(prev =>
      prev.includes(label) ? prev.filter(c => c !== label) : [...prev, label]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <View style={styles.header}>
        <Text style={styles.title}>Volunteer</Text>
        <TouchableOpacity onPress={() => navigation.navigate('VolunteerDashboard')}>
          <Text style={styles.dashboardLink}>My Dashboard</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
        contentContainerStyle={styles.content}
      >
        {/* Hero Banner */}
        <View style={styles.heroBanner}>
          <Text style={styles.heroEmoji}>⚡</Text>
          <Text style={styles.heroTitle}>Join the Movement</Text>
          <Text style={styles.heroSubtitle}>Choose your role and make a difference for Gen Z India</Text>
        </View>

        {/* Categories Grid */}
        <Text style={styles.sectionTitle}>Choose Your Role</Text>
        <View style={styles.categoryGrid}>
          {VOLUNTEER_CATEGORIES.map((cat) => {
            const isJoined = joinedCategories.includes(cat.label);
            return (
              <TouchableOpacity
                key={cat.label}
                style={[styles.categoryCard, isJoined && styles.categoryCardActive]}
                onPress={() => toggleJoin(cat.label)}
                activeOpacity={0.8}
              >
                <View style={[styles.categoryIconWrap, { backgroundColor: cat.color + '22' }]}>
                  <Ionicons name={cat.icon} size={26} color={cat.color} />
                </View>
                <Text style={styles.categoryLabel}>{cat.label}</Text>
                <Text style={styles.categoryDesc}>{cat.desc}</Text>
                {isJoined && (
                  <View style={styles.joinedBadge}>
                    <Ionicons name="checkmark" size={10} color="#fff" />
                    <Text style={styles.joinedBadgeText}>Joined</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Activity Dashboard Preview */}
        <Text style={styles.sectionTitle}>Your Activity</Text>
        <View style={styles.scoreRow}>
          {[
            { label: 'Activity Score', value: '240', icon: 'flash', color: theme.colors.primary },
            { label: 'Contribution', value: '85', icon: 'star', color: '#F59E0B' },
            { label: 'Tasks Done', value: '12', icon: 'checkmark-circle', color: '#22C55E' },
          ].map((item, idx) => (
            <View key={idx} style={styles.scoreCard}>
              <Ionicons name={item.icon as any} size={22} color={item.color} />
              <Text style={[styles.scoreValue, { color: item.color }]}>{item.value}</Text>
              <Text style={styles.scoreLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Open Tasks */}
        <Text style={styles.sectionTitle}>Open Tasks</Text>
        {MOCK_TASKS.map(task => {
          const status = STATUS_CONFIG[task.status];
          return (
            <View key={task.id} style={styles.taskCard}>
              <View style={styles.taskHeader}>
                <View style={[styles.taskStatusBadge, { backgroundColor: status.bg }]}>
                  <Text style={[styles.taskStatusText, { color: status.color }]}>{status.label}</Text>
                </View>
                <View style={styles.taskPoints}>
                  <Ionicons name="star" size={12} color="#F59E0B" />
                  <Text style={styles.taskPointsText}>{task.points} pts</Text>
                </View>
              </View>
              <Text style={styles.taskTitle}>{task.title}</Text>
              <Text style={styles.taskCategory}>{task.category}</Text>
              <TouchableOpacity style={styles.taskBtn}>
                <Text style={styles.taskBtnText}>View Task →</Text>
              </TouchableOpacity>
            </View>
          );
        })}
      </ScrollView>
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
  dashboardLink: { color: theme.colors.primary, fontSize: 14, fontWeight: '600' },
  content: { paddingBottom: theme.spacing.xxl },
  heroBanner: {
    margin: theme.spacing.md, backgroundColor: theme.colors.primary + '15',
    borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: theme.colors.primary + '33',
    padding: theme.spacing.lg, alignItems: 'center',
  },
  heroEmoji: { fontSize: 36, marginBottom: theme.spacing.sm },
  heroTitle: { color: theme.colors.text, fontSize: 20, fontWeight: 'bold', marginBottom: theme.spacing.xs },
  heroSubtitle: { color: theme.colors.textSecondary, fontSize: 13, textAlign: 'center', lineHeight: 18 },
  sectionTitle: {
    ...theme.typography.heading3, fontSize: 17,
    paddingHorizontal: theme.spacing.md, marginTop: theme.spacing.md, marginBottom: theme.spacing.sm,
  },
  categoryGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: theme.spacing.md, gap: theme.spacing.sm,
  },
  categoryCard: {
    width: '47%', backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg, borderWidth: 1, borderColor: theme.colors.border,
    padding: theme.spacing.md, alignItems: 'center',
  },
  categoryCardActive: { borderColor: theme.colors.primary, borderWidth: 2 },
  categoryIconWrap: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.sm },
  categoryLabel: { color: theme.colors.text, fontSize: 13, fontWeight: '700', textAlign: 'center', marginBottom: 4 },
  categoryDesc: { color: theme.colors.textSecondary, fontSize: 11, textAlign: 'center', lineHeight: 15 },
  joinedBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 3,
    backgroundColor: theme.colors.primary, borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.sm, paddingVertical: 2, marginTop: theme.spacing.sm,
  },
  joinedBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  scoreRow: {
    flexDirection: 'row', paddingHorizontal: theme.spacing.md, gap: theme.spacing.sm, marginBottom: theme.spacing.sm,
  },
  scoreCard: {
    flex: 1, backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md, alignItems: 'center', gap: theme.spacing.xs,
  },
  scoreValue: { fontSize: 22, fontWeight: 'bold' },
  scoreLabel: { color: theme.colors.textSecondary, fontSize: 11, textAlign: 'center' },
  taskCard: {
    marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
  },
  taskHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: theme.spacing.sm },
  taskStatusBadge: { borderRadius: theme.borderRadius.full, paddingHorizontal: theme.spacing.sm, paddingVertical: 3 },
  taskStatusText: { fontSize: 11, fontWeight: '700' },
  taskPoints: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  taskPointsText: { color: '#F59E0B', fontSize: 12, fontWeight: '600' },
  taskTitle: { color: theme.colors.text, fontSize: 15, fontWeight: '600', marginBottom: 4 },
  taskCategory: { color: theme.colors.textSecondary, fontSize: 12, marginBottom: theme.spacing.md },
  taskBtn: {
    borderWidth: 1, borderColor: theme.colors.primary, borderRadius: theme.borderRadius.sm,
    paddingVertical: theme.spacing.xs, paddingHorizontal: theme.spacing.md, alignSelf: 'flex-start',
  },
  taskBtnText: { color: theme.colors.primary, fontSize: 13, fontWeight: '600' },
}));

export default VolunteerScreen;
