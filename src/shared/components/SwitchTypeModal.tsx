import React from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../core/theme';
import { useTranslation } from '../../core/i18n';

interface SwitchTypeModalProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (type: 'Post' | 'Campaign' | 'Event') => void;
  currentType: 'Post' | 'Campaign' | 'Event';
}

export const SwitchTypeModal: React.FC<SwitchTypeModalProps> = ({ visible, onClose, onSelect, currentType }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { t } = useTranslation();

  const options = [
    { type: 'Post' as const, label: t('Create Post'), icon: 'create-outline' },
    { type: 'Campaign' as const, label: t('Create Campaign'), icon: 'megaphone-outline' },
    { type: 'Event' as const, label: t('Create Event'), icon: 'calendar-outline' },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.menuContainer}>
          {options.map((opt) => (
            <TouchableOpacity 
              key={opt.type} 
              style={[styles.menuItem, currentType === opt.type && styles.menuItemActive]} 
              onPress={() => onSelect(opt.type)}
            >
              <Ionicons 
                name={opt.icon as any} 
                size={20} 
                color={currentType === opt.type ? theme.colors.primary : theme.colors.text} 
              />
              <Text style={[styles.menuText, currentType === opt.type && styles.menuTextActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 100, // Roughly below header
  },
  menuContainer: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.borderRadius.lg,
    padding: theme.spacing.sm,
    width: 220,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.md,
    gap: 12,
  },
  menuItemActive: {
    backgroundColor: theme.colors.primary + '15',
  },
  menuText: {
    fontSize: 15,
    fontWeight: '500',
    color: theme.colors.text,
  },
  menuTextActive: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
}));
