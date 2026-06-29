import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Modal, StyleSheet, Alert, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../../core/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useAuthStore } from '../../store/useAuthStore';
import { makeStyles, useAppTheme } from '../../core/theme';
import { showToast } from './Toast';
import { validateMessage } from '../../core/moderationEngine';
import { useTranslation } from '../../core/i18n';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ShareToChatModalProps {
  visible: boolean;
  onClose: () => void;
  cardId: string;
  cardType: 'post' | 'campaign' | 'event';
  title: string;
  imageUrl?: string;
  authorName: string;
}

export const ShareToChatModal: React.FC<ShareToChatModalProps> = ({
  visible, onClose, cardId, cardType, title, imageUrl, authorName
}) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { user, isAuthenticated } = useAuthStore();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSend = async () => {
    if (!isAuthenticated || !user) {
      showToast('Please login to share to chat', 'error');
      onClose();
      return;
    }

    const textToSend = message.trim();
    if (textToSend) {
      const validation = validateMessage(textToSend);
      if (!validation.isValid) {
        Alert.alert('Warning', validation.reason);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'chat_room'), {
        text: textToSend,
        userId: user.id,
        userName: user.fullName || 'Anonymous',
        userAvatar: user.profilePhoto || '',
        createdAt: serverTimestamp(),
        type: 'shared_card',
        sharedCard: {
          id: cardId,
          cardType,
          title,
          imageUrl: imageUrl || '',
          authorName
        }
      });
      showToast('Shared to Chat Room!', 'success');
      setMessage('');
      onClose();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to share to chat');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView 
        style={styles.overlay} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.modalContent, { paddingBottom: Math.max(insets.bottom + 20, Platform.OS === 'ios' ? 40 : 20) }]}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Share to Chat Room</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.previewContainer}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.previewImage} />
            ) : (
              <View style={styles.previewIconPlaceholder}>
                <Ionicons 
                  name={cardType === 'post' ? 'document-text' : cardType === 'event' ? 'calendar' : 'megaphone'} 
                  size={32} 
                  color={theme.colors.primary} 
                />
              </View>
            )}
            <View style={styles.previewTextContainer}>
              <Text style={styles.previewTitle} numberOfLines={2}>{title}</Text>
              <Text style={styles.previewSubtitle}>By {authorName}</Text>
            </View>
          </View>

          <TextInput
            style={styles.input}
            placeholder="Add an optional message..."
            placeholderTextColor={theme.colors.textSecondary}
            value={message}
            onChangeText={setMessage}
            multiline
            maxLength={300}
          />

          <TouchableOpacity 
            style={[styles.sendButton, isSubmitting && styles.sendButtonDisabled]} 
            onPress={handleSend}
            disabled={isSubmitting}
          >
            <Text style={styles.sendButtonText}>
              {isSubmitting ? 'Sending...' : 'Send to Chat'}
            </Text>
            <Ionicons name="send" size={18} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  closeButton: {
    padding: 4,
  },
  previewContainer: {
    flexDirection: 'row',
    backgroundColor: theme.colors.background,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  previewImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  previewIconPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: theme.colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTextContainer: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 4,
  },
  previewSubtitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  input: {
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 12,
    color: theme.colors.text,
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  sendButton: {
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 12,
    gap: 8,
  },
  sendButtonDisabled: {
    opacity: 0.7,
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
}));
