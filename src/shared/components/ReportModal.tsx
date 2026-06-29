import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../core/theme';
import { Input } from './Input';
import { Button } from './Button';
import { useTranslation } from '../../core/i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ReportModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (reason: string, details: string) => void;
  title?: string;
}

const REPORT_REASONS = [
  'Spam',
  'Hate Speech',
  'Harassment',
  'Fake Information',
  'Violence',
  'Other',
];

export const ReportModal: React.FC<ReportModalProps> = ({
  visible,
  onClose,
  onSubmit,
  title = 'Report Content',
}) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [details, setDetails] = useState('');

  const handleSubmit = () => {
    if (selectedReason) {
      onSubmit(selectedReason, details);
      // Reset state after submission
      setSelectedReason(null);
      setDetails('');
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={[styles.modalContainer, { paddingBottom: Math.max(insets.bottom + 20, Platform.OS === 'ios' ? 40 : 24) }]}
            >
              <View style={styles.header}>
                <Text style={styles.title}>{t(title)}</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Ionicons name="close" size={24} color={theme.colors.text} />
                </TouchableOpacity>
              </View>

              <Text style={styles.subtitle}>
                {t('Why are you reporting this? Your report is anonymous.')}
              </Text>

              <View style={styles.reasonsGrid}>
                {REPORT_REASONS.map((reason) => {
                  const isSelected = selectedReason === reason;
                  return (
                    <TouchableOpacity
                      key={reason}
                      style={[
                        styles.reasonPill,
                        isSelected && styles.reasonPillSelected,
                      ]}
                      onPress={() => setSelectedReason(reason)}
                    >
                      <Text
                        style={[
                          styles.reasonText,
                          isSelected && styles.reasonTextSelected,
                        ]}
                      >
                        {t(reason)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Input
                label={t('Additional Details (Optional)')}
                placeholder={t('Provide any additional context...')}
                value={details}
                onChangeText={setDetails}
                multiline
              />

              <Button
                title={t('Submit Report')}
                onPress={handleSubmit}
                variant="primary"
                disabled={!selectedReason}
                style={styles.submitBtn}
              />
            </KeyboardAvoidingView>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const useStyles = makeStyles((theme) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.7)',
      justifyContent: 'flex-end',
    },
    modalContainer: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: theme.borderRadius.xl,
      borderTopRightRadius: theme.borderRadius.xl,
      padding: theme.spacing.xl,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: theme.spacing.lg,
    },
    title: {
      fontSize: 20,
      fontWeight: 'bold',
      color: theme.colors.text,
    },
    closeBtn: {
      padding: theme.spacing.xs,
    },
    subtitle: {
      color: theme.colors.textSecondary,
      marginBottom: theme.spacing.lg,
      fontSize: 14,
    },
    reasonsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.xl,
    },
    reasonPill: {
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.borderRadius.full,
      backgroundColor: theme.colors.card,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    reasonPillSelected: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    reasonText: {
      color: theme.colors.textSecondary,
      fontSize: 14,
      fontWeight: '500',
    },
    reasonTextSelected: {
      color: '#FFFFFF',
      fontWeight: '600',
    },
    submitBtn: {
      marginTop: theme.spacing.lg,
    },
  })
);
