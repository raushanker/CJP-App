/**
 * OptionsSheet — Native-feeling bottom action sheet for 3-dot menus.
 * Matches the style of card menus consistently across the app.
 */
import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../core/theme';

export interface OptionItem {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  destructive?: boolean;
}

interface OptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  options: OptionItem[];
}

export const OptionsSheet: React.FC<OptionsSheetProps> = ({
  visible,
  onClose,
  title,
  options,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheet}>
              {/* Handle */}
              <View style={styles.handle} />

              {/* Title */}
              {title ? (
                <Text style={styles.title}>{title}</Text>
              ) : null}

              {/* Options */}
              {options.map((opt, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.option,
                    idx < options.length - 1 && styles.optionBorder,
                  ]}
                  onPress={() => {
                    onClose();
                    // Small delay so sheet closes before alert opens
                    setTimeout(opt.onPress, 200);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.iconWrap,
                    { backgroundColor: opt.destructive
                        ? '#EF444420'
                        : theme.colors.primary + '18' },
                  ]}>
                    <Ionicons
                      name={opt.icon}
                      size={20}
                      color={opt.destructive ? '#EF4444' : theme.colors.primary}
                    />
                  </View>
                  <Text style={[
                    styles.optionText,
                    opt.destructive && styles.destructiveText,
                  ]}>
                    {opt.label}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={opt.destructive ? '#EF4444' : theme.colors.textSecondary}
                  />
                </TouchableOpacity>
              ))}

              {/* Cancel */}
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
    paddingTop: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: theme.colors.border,
    alignSelf: 'center',
    marginBottom: 16,
  },
  title: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
    textAlign: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 14,
  },
  optionBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '500',
  },
  destructiveText: {
    color: '#EF4444',
  },
  cancelBtn: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: theme.borderRadius.md,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
  },
  cancelText: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
}));

export default OptionsSheet;
