import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme, makeStyles } from '../../core/theme';
import type { SavedItemPreview } from '../types';
import { useAuthStore } from '../../store/useAuthStore';
import { useTranslation } from '../../core/i18n';

interface SavedItemCardProps {
  item: SavedItemPreview;
  onPress?: () => void;
}

export const SavedItemCard: React.FC<SavedItemCardProps> = ({ item, onPress }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { t } = useTranslation();
  const toggleSavedItem = useAuthStore(state => state.toggleSavedItem);

  const getIconForType = () => {
    switch (item.type) {
      case 'post': return 'document-text-outline';
      case 'campaign': return 'megaphone-outline';
      case 'event': return 'calendar-outline';
      default: return 'bookmark-outline';
    }
  };

  const getTypeName = () => {
    switch (item.type) {
      case 'post': return t('Post');
      case 'campaign': return t('Campaign');
      case 'event': return t('Event');
      default: return t('Item');
    }
  };

  const handleUnsave = async () => {
    await toggleSavedItem(item);
  };

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.iconContainer}>
        <Ionicons name={getIconForType() as any} size={24} color={theme.colors.primary} />
      </View>
      <View style={styles.contentContainer}>
        <View style={styles.header}>
          <Text style={styles.typeText}>{getTypeName()}</Text>
          <Text style={styles.dateText}>{new Date(item.savedAt).toLocaleDateString()}</Text>
        </View>
        <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
        {item.authorName && (
          <Text style={styles.authorText}>By {item.authorName}</Text>
        )}
      </View>
      {item.imageUrl && (
        <Image source={{ uri: item.imageUrl }} style={styles.thumbnail} />
      )}
      <TouchableOpacity style={styles.unsaveButton} onPress={handleUnsave}>
        <Ionicons name="bookmark" size={24} color={theme.colors.primary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
};

const useStyles = makeStyles((theme: any) => StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    ...theme.shadows.card,
    alignItems: 'center',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  contentContainer: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  typeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginRight: 8,
  },
  dateText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  title: {
    ...theme.typography.body1,
    fontWeight: '600',
    color: theme.colors.text,
  },
  authorText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 4,
  },
  thumbnail: {
    width: 50,
    height: 50,
    borderRadius: 8,
    marginLeft: theme.spacing.md,
  },
  unsaveButton: {
    padding: theme.spacing.sm,
    marginLeft: theme.spacing.xs,
  },
}));
