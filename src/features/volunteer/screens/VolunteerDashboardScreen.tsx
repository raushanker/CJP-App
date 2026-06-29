import React from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import { View, Text, ScrollView, StyleSheet, TouchableOpacity, FlatList } from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { Header } from '../../../shared/components';

const ACHIEVEMENTS = [
  { icon: '🌟', label: 'First Post', earned: true },
  { icon: '🔥', label: 'Hot Streak', earned: true },
  { icon: '🏆', label: 'Top Volunteer', earned: false },
  { icon: '💪', label: '10 Tasks', earned: true },
  { icon: '📢', label: 'Campaigner', earned: false },
  { icon: '🌍', label: 'Community Leader', earned: false },
];

const TASKS = [
  { id: '1', title: 'Share Youth Summit announcement on Instagram', status: 'in_progress', points: 50, due: 'Today' },
  { id: '2', title: 'Register 5 new members in your district', status: 'pending', points: 150, due: 'Jun 30' },
  { id: '3', title: 'Create a post about CJP campaigns', status: 'pending', points: 75, due: 'Jul 1' },
];

const COMPLETED_TASKS = [
  { id: 'c1', title: 'Joined CJP as Digital Warrior', points: 100, date: 'Jan 15' },
  { id: 'c2', title: 'Completed profile setup', points: 50, date: 'Jan 15' },
  { id: 'c3', title: 'Shared first CJP post', points: 25, date: 'Jan 16' },
  { id: 'c4', title: 'Signed 3 petitions', points: 75, date: 'Jan 20' },
];

const STATUS_COLOR: Record<string, string> = {
  pending: '#F59E0B',
  in_progress: '#3B82F6',
  completed: '#22C55E',
};

const VolunteerDashboardScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();

  const navigation = useNavigation<any>();

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header title="Volunteer Dashboard" showBack onBack={() => navigation.goBack()} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {/* Stats Row */}
        <View style={styles.statsRow}>
          {[
            { label: 'Activity Score', value: '240', color: theme.colors.primary, icon: 'flash' },
            { label: 'Contribution', value: '85', color: '#F59E0B', icon: 'star' },
            { label: 'Tasks Done', value: '12', color: '#22C55E', icon: 'checkmark-done' },
          ].map((stat, idx) => (
            <View key={idx} style={styles.statCard}>
              <Ionicons name={stat.icon as any} size={24} color={stat.color} />
              <Text style={[styles.statValue, { color: stat.color }]}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Categories Badge Row */}
        <Text style={styles.sectionTitle}>My Roles</Text>
        <View style={styles.rolesRow}>
          {['Digital Warrior', 'Content Creator'].map((role, idx) => (
            <View key={idx} style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>{role}</Text>
            </View>
          ))}
        </View>

        {/* Achievements */}
        <Text style={styles.sectionTitle}>Achievements</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.achievementsScroll}>
          {ACHIEVEMENTS.map((a, idx) => (
            <View key={idx} style={[styles.achievementCard, !a.earned && styles.achievementLocked]}>
              <Text style={styles.achievementIcon}>{a.icon}</Text>
              <Text style={[styles.achievementLabel, !a.earned && { color: theme.colors.textSecondary }]}>
                {a.label}
              </Text>
              {!a.earned && (
                <Ionicons name="lock-closed" size={12} color={theme.colors.textSecondary} style={styles.lockIcon} />
              )}
            </View>
          ))}
        </ScrollView>

        {/* Active Tasks */}
        <Text style={styles.sectionTitle}>Active Tasks</Text>
        {TASKS.map(task => (
          <View key={task.id} style={styles.taskCard}>
            <View style={styles.taskRow}>
              <View style={[styles.taskDot, { backgroundColor: STATUS_COLOR[task.status] }]} />
              <View style={styles.taskInfo}>
                <Text style={styles.taskTitle}>{task.title}</Text>
                <View style={styles.taskMeta}>
                  <Text style={styles.taskDue}>Due: {task.due}</Text>
                  <View style={styles.taskPoints}>
                    <Ionicons name="star" size={11} color="#F59E0B" />
                    <Text style={styles.taskPointsText}>{task.points} pts</Text>
                  </View>
                </View>
              </View>
            </View>
            <TouchableOpacity style={styles.startBtn}>
              <Text style={styles.startBtnText}>
                {task.status === 'in_progress' ? 'Continue →' : 'Start Task →'}
              </Text>
            </TouchableOpacity>
          </View>
        ))}

        {/* Completed History */}
        <Text style={styles.sectionTitle}>Completed Tasks</Text>
        {COMPLETED_TASKS.map(task => (
          <View key={task.id} style={styles.completedTask}>
            <View style={styles.completedIcon}>
              <Ionicons name="checkmark-circle" size={20} color="#22C55E" />
            </View>
            <View style={styles.completedInfo}>
              <Text style={styles.completedTitle}>{task.title}</Text>
              <Text style={styles.completedDate}>{task.date}</Text>
            </View>
            <View style={styles.completedPoints}>
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text style={styles.completedPointsText}>+{task.points}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { paddingBottom: theme.spacing.xxl },
  statsRow: { flexDirection: 'row', padding: theme.spacing.md, gap: theme.spacing.sm },
  statCard: {
    flex: 1, backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
    alignItems: 'center', gap: theme.spacing.xs,
  },
  statValue: { fontSize: 26, fontWeight: 'bold' },
  statLabel: { color: theme.colors.textSecondary, fontSize: 11, textAlign: 'center' },
  sectionTitle: {
    ...theme.typography.heading3, fontSize: 17,
    paddingHorizontal: theme.spacing.md, marginTop: theme.spacing.md, marginBottom: theme.spacing.sm,
  },
  rolesRow: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: theme.spacing.md, gap: theme.spacing.sm, marginBottom: theme.spacing.sm },
  roleBadge: {
    backgroundColor: theme.colors.primary + '22', borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.xs,
    borderWidth: 1, borderColor: theme.colors.primary + '44',
  },
  roleBadgeText: { color: theme.colors.primary, fontSize: 13, fontWeight: '600' },
  achievementsScroll: { paddingLeft: theme.spacing.md, paddingBottom: theme.spacing.sm },
  achievementCard: {
    width: 90, alignItems: 'center', backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md, borderWidth: 1, borderColor: theme.colors.border,
    padding: theme.spacing.sm, marginRight: theme.spacing.sm, position: 'relative',
  },
  achievementLocked: { opacity: 0.5 },
  achievementIcon: { fontSize: 28, marginBottom: theme.spacing.xs },
  achievementLabel: { color: theme.colors.text, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  lockIcon: { position: 'absolute', top: 6, right: 6 },
  taskCard: {
    marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.md,
    borderWidth: 1, borderColor: theme.colors.border, padding: theme.spacing.md,
  },
  taskRow: { flexDirection: 'row', gap: theme.spacing.md, marginBottom: theme.spacing.md },
  taskDot: { width: 10, height: 10, borderRadius: 5, marginTop: 5 },
  taskInfo: { flex: 1 },
  taskTitle: { color: theme.colors.text, fontSize: 14, fontWeight: '600', marginBottom: 6 },
  taskMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  taskDue: { color: theme.colors.textSecondary, fontSize: 12 },
  taskPoints: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  taskPointsText: { color: '#F59E0B', fontSize: 12, fontWeight: '600' },
  startBtn: {
    borderWidth: 1, borderColor: theme.colors.primary, borderRadius: theme.borderRadius.sm,
    paddingVertical: theme.spacing.xs, paddingHorizontal: theme.spacing.md, alignSelf: 'flex-start',
  },
  startBtnText: { color: theme.colors.primary, fontSize: 13, fontWeight: '600' },
  completedTask: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm, borderBottomWidth: 1, borderBottomColor: theme.colors.border, gap: theme.spacing.md,
  },
  completedIcon: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  completedInfo: { flex: 1 },
  completedTitle: { color: theme.colors.text, fontSize: 13, fontWeight: '500' },
  completedDate: { color: theme.colors.textSecondary, fontSize: 11, marginTop: 2 },
  completedPoints: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  completedPointsText: { color: '#F59E0B', fontSize: 13, fontWeight: '700' },
}));

export default VolunteerDashboardScreen;
