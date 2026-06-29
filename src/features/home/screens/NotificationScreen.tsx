import React, { useState, useMemo } from 'react';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';

import {
  View, Text, FlatList, StyleSheet, TouchableOpacity, RefreshControl, Image, Alert, Linking, Platform
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { EmptyState, Header } from '../../../shared/components';
import { useNavigation } from '@react-navigation/native';
import { useNotificationStore } from '../../../store/useNotificationStore';
import type { NotificationType } from '../../../shared/types';
import { useTranslation } from '../../../core/i18n';

const formatNotifTime = (t: (key: string) => string, createdAt?: string, timeStr?: string) => {
  if (timeStr) return timeStr;
  if (!createdAt) return '';
  const diff = Date.now() - new Date(createdAt).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return t('Just now');
  if (mins < 60) return `${mins}${t('m ago')}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}${t('h ago')}`;
  const days = Math.floor(hours / 24);
  return `${days}${t('d ago')}`;
};

const getIconMap = (theme: any): Record<NotificationType, { name: keyof typeof Ionicons.glyphMap; color: string }> => ({
  campaign: { name: 'megaphone', color: theme.colors.primary },
  petition: { name: 'document-text', color: theme.colors.accent },
  event: { name: 'calendar', color: '#3B82F6' },
  volunteer: { name: 'people', color: '#22C55E' },
  announcement: { name: 'notifications', color: '#F59E0B' },
  general: { name: 'information-circle', color: '#22C55E' },
  like: { name: 'heart', color: '#EF4444' },
  comment: { name: 'chatbubble', color: '#3B82F6' },
});

type FilterType = 'All' | 'Unread' | 'Admin' | 'Events' | 'Campaigns';

const NotificationScreen: React.FC = () => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  const { t } = useTranslation();

  const { notifications, markAsRead, markAllAsRead, deleteNotification, clearAllNotifications } = useNotificationStore();
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');

  const onRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1200);
  };

  const filteredNotifications = useMemo(() => {
    switch (activeFilter) {
      case 'Unread': return notifications.filter(n => !n.read);
      case 'Admin': return notifications.filter(n => n.type === 'announcement');
      case 'Events': return notifications.filter(n => n.type === 'event');
      case 'Campaigns': return notifications.filter(n => n.type === 'campaign');
      default: return notifications;
    }
  }, [notifications, activeFilter]);

  const handlePress = (item: any) => {
    if (!item.read) markAsRead(item.id);
    if (item.data?.link) {
      // Allow external links (https://) or internal paths (campaigns/123)
      if (item.data.link.startsWith('http')) {
        Linking.openURL(item.data.link).catch(err => console.error('Failed to open URL', err));
      } else {
        Linking.openURL(`cjp://${item.data.link}`).catch(err => console.error('Failed to open deep link', err));
      }
    }
  };

  const handleLongPress = (item: any) => {
    Alert.alert(
      t('Delete Notification'),
      t('Remove this notification from your inbox?'),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Delete'), style: 'destructive', onPress: () => deleteNotification(item.id) }
      ]
    );
  };

  const confirmMarkAll = () => {
    if (Platform.OS === 'web') {
      if (window.confirm(t('Mark all notifications as read?'))) {
        markAllAsRead();
      }
      return;
    }
    Alert.alert(
      t('Mark All Read'),
      t('Mark all notifications as read?'),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Yes'), onPress: () => markAllAsRead() }
      ]
    );
  };

  const confirmClearAll = () => {
    if (Platform.OS === 'web') {
      if (window.confirm(t('Are you sure you want to delete all notifications? This cannot be undone.'))) {
        clearAllNotifications();
      }
      return;
    }
    Alert.alert(
      t('Clear All Notifications'),
      t('Are you sure you want to delete all notifications? This cannot be undone.'),
      [
        { text: t('Cancel'), style: 'cancel' },
        { text: t('Clear All'), style: 'destructive', onPress: () => clearAllNotifications() }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
      <Header 
        title={t("Notifications")} 
        showBack 
        onBack={() => navigation.goBack()}
        rightContent={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {notifications.some(n => !n.read) && (
              <TouchableOpacity onPress={confirmMarkAll} style={styles.headerBtn}>
                <Ionicons name="checkmark-done" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}
            {notifications.length > 0 && (
              <TouchableOpacity onPress={confirmClearAll} style={styles.headerBtn}>
                <Ionicons name="trash-outline" size={20} color="#EF4444" />
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Filters and Clear */}
      <View style={styles.filterContainer}>
        <View style={styles.filterRow}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={['All', 'Unread', 'Admin', 'Events', 'Campaigns'] as FilterType[]}
            keyExtractor={item => item}
            contentContainerStyle={{ paddingHorizontal: theme.spacing.md, gap: 8 }}
            style={{ flex: 1 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.filterChip, activeFilter === item && styles.filterChipActive]}
                onPress={() => setActiveFilter(item)}
              >
                <Text style={[styles.filterChipText, activeFilter === item && styles.filterChipTextActive]}>
                  {t(item)}
                </Text>
              </TouchableOpacity>
            )}
              />
        </View>
      </View>

      <FlatList
        data={filteredNotifications}
        keyExtractor={item => item.id}
        contentContainerStyle={filteredNotifications.length === 0 ? styles.emptyContainer : styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            icon="notifications-off-outline"
            title={t("No Notifications")}
            subtitle={t("You're all caught up! Check back later.")}
          />
        }
        renderItem={({ item }) => {
          const iconConfig = getIconMap(theme)[item.type] || getIconMap(theme).general;
          return (
            <TouchableOpacity
              style={[styles.notifItem, !item.read && styles.notifItemUnread]}
              onPress={() => handlePress(item)}
              onLongPress={() => handleLongPress(item)}
              activeOpacity={0.7}
            >
              {!item.read && <View style={styles.unreadDot} />}
              <View style={[styles.iconCircle, { backgroundColor: iconConfig.color + '22' }]}>
                <Ionicons name={iconConfig.name} size={20} color={iconConfig.color} />
              </View>
              <View style={styles.notifContent}>
                <View style={styles.notifRow}>
                  <Text style={[styles.notifTitle, !item.read && styles.notifTitleUnread]}>
                    {item.title}
                  </Text>
                  <Text style={styles.notifTime}>{formatNotifTime(t, item.createdAt, (item as any).time)}</Text>
                </View>
                <Text style={styles.notifBody} numberOfLines={2}>{item.body}</Text>
                {item.data?.imageUrl && (
                  <Image source={{ uri: item.data.imageUrl }} style={styles.notifImage} />
                )}
              </View>
            </TouchableOpacity>
          );
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  filterContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: theme.spacing.md,
  },
  headerBtn: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterChipText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#FFF',
  },
  listContent: { paddingBottom: theme.spacing.xxl },
  emptyContainer: { flex: 1, justifyContent: 'center' },
  notifItem: {
    flexDirection: 'row', alignItems: 'flex-start', padding: theme.spacing.md,
    backgroundColor: theme.colors.background, position: 'relative',
  },
  notifItemUnread: { backgroundColor: theme.colors.primary + '0A' },
  unreadDot: {
    position: 'absolute', top: 20, left: 6, width: 8, height: 8,
    backgroundColor: theme.colors.primary, borderRadius: 4,
  },
  iconCircle: {
    width: 46, height: 46, borderRadius: 23,
    alignItems: 'center', justifyContent: 'center', marginRight: theme.spacing.md,
    marginLeft: 6,
  },
  notifContent: { flex: 1 },
  notifRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  notifTitle: { color: theme.colors.textSecondary, fontSize: 15, fontWeight: '500', flex: 1, marginRight: theme.spacing.sm },
  notifTitleUnread: { color: theme.colors.text, fontWeight: '700' },
  notifBody: { color: theme.colors.textSecondary, fontSize: 14, lineHeight: 20 },
  notifImage: {
    width: '100%',
    height: 140,
    borderRadius: 12,
    marginTop: 12,
    backgroundColor: theme.colors.border,
  },
  notifTime: { color: theme.colors.textSecondary, fontSize: 12 },
  separator: { height: 1, backgroundColor: theme.colors.border, marginLeft: theme.spacing.md + 52 + theme.spacing.md },
}));

export default NotificationScreen;
