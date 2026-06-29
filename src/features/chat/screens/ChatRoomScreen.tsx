import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  KeyboardAvoidingView, Platform, StyleSheet, Alert, Modal, ScrollView, Image, Linking
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from '../../../shared/components/SafeAreaView';
import { Ionicons } from '@expo/vector-icons';
import { db, functions } from '../../../core/firebase';
import { collection, query, orderBy, onSnapshot, serverTimestamp, limit, updateDoc, doc, deleteDoc, addDoc, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { useAuthStore } from '../../../store/useAuthStore';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { validateMessage } from '../../../core/moderationEngine';
import Avatar from '../../../shared/components/Avatar';
import { formatTimeAgo } from '../../../core/timeUtils';
import { useTranslation } from '../../../core/i18n';
import { showToast } from '../../../shared/components/Toast';
import { ActionMenu, ActionMenuItem } from '../../../shared/components/ActionMenu';

const HIDDEN_MESSAGES_KEY = 'cjp_hidden_messages';

export interface ChatMessage {
  id: string;
  text: string;
  userId: string;
  userName: string;
  userAvatar: string;
  createdAt: any;
  type: 'text' | 'poll' | 'shared_card';
  isPending?: boolean;
  isPinned?: boolean;
  poll?: {
    question: string;
    options: { text: string; votes: string[] }[];
  };
  sharedCard?: {
    id: string;
    cardType: 'post' | 'campaign' | 'event';
    title: string;
    imageUrl?: string;
    authorName: string;
  };
}

const ChatRoomScreen: React.FC<{ navigation: any }> = ({ navigation }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { user, isAuthenticated } = useAuthStore();
  const { t } = useTranslation();
  const flatListRef = useRef<FlatList>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isPollMode, setIsPollMode] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pinnedMessage, setPinnedMessage] = useState<ChatMessage | null>(null);
  
  const tickColor = theme.isDark ? '#001a66' : '#4da6ff'; // Dark navy for dark mode (orange bubble), light cyan for light mode (maroon bubble)
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [messageLimit, setMessageLimit] = useState(20);
  const [showGuidelines, setShowGuidelines] = useState(false);
  const [guidelinesLang, setGuidelinesLang] = useState<'en' | 'hi'>('en');
  const [showBlockList, setShowBlockList] = useState(false);
  const [headerMenuVisible, setHeaderMenuVisible] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedMessage, setSelectedMessage] = useState<ChatMessage | null>(null);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [hiddenMessages, setHiddenMessages] = useState<string[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const BLOCKED_USERS_KEY = `@cjp_chat_blocked_users_${user?.id}`;
  const HIDDEN_MESSAGES_KEY = `@cjp_chat_hidden_msgs_${user?.id}`;

  useEffect(() => {
    const loadStoredData = async () => {
      if (!user) return;
      try {
        const storedBlocked = await AsyncStorage.getItem(BLOCKED_USERS_KEY);
        if (storedBlocked) setBlockedUsers(JSON.parse(storedBlocked));

        const storedHidden = await AsyncStorage.getItem(HIDDEN_MESSAGES_KEY);
        if (storedHidden) setHiddenMessages(JSON.parse(storedHidden));
      } catch (e) {}
    };
    loadStoredData();
  }, [user]);

  const handleBlockUser = async (targetUserId: string) => {
    try {
      if (blockedUsers.includes(targetUserId)) return;
      const newBlocked = [...blockedUsers, targetUserId];
      setBlockedUsers(newBlocked);
      await AsyncStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify(newBlocked));
      showToast('User blocked. You will no longer see their messages.', 'success');
    } catch (e) {
      showToast('Failed to block user', 'error');
    }
  };

  const handleUnblockUser = async (targetUserId: string) => {
    try {
      const newBlocked = blockedUsers.filter(id => id !== targetUserId);
      setBlockedUsers(newBlocked);
      await AsyncStorage.setItem(BLOCKED_USERS_KEY, JSON.stringify(newBlocked));
      showToast('User unblocked', 'success');
    } catch (e) {}
  };

  const handleReportMessage = async (messageId: string) => {
    Alert.alert('Report Message', 'Why are you reporting this message?', [
      { text: 'Abuse/Harassment', onPress: () => submitReport(messageId, 'Abuse') },
      { text: 'Spam', onPress: () => submitReport(messageId, 'Spam') },
      { text: 'Cancel', style: 'cancel' }
    ]);
  };

  const submitReport = async (messageId: string, reason: string) => {
    // In a real app, write to 'reports' collection.
    showToast(`Message reported for ${reason}.`, 'success');
  };

  const handleDeleteMessage = async (messageId: string, isOwnMessage: boolean = false) => {
    try {
      await deleteDoc(doc(db, 'chat_room', messageId));
      showToast(isOwnMessage ? 'Message deleted for everyone' : 'Message deleted by Admin', 'success');
    } catch (e) {
      showToast('Failed to delete', 'error');
    }
  };

  const handleBanUser = async (userId: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { bannedFromChat: true });
      showToast('User banned from Chat Room');
    } catch (e) {
      showToast('Failed to ban user', 'error');
    }
  };

  const handleMessageLongPress = (item: ChatMessage) => {
    if (selectedMessageIds.length > 0) return;
    setSelectedMessage(item);
  };

  const handleMessagePress = (item: ChatMessage) => {
    if (selectedMessageIds.length > 0) {
      if (selectedMessageIds.includes(item.id)) {
        setSelectedMessageIds(prev => prev.filter(id => id !== item.id));
      } else {
        setSelectedMessageIds(prev => [...prev, item.id]);
      }
    }
  };

  const handleSelectMultiple = () => {
    if (selectedMessage) {
      setSelectedMessageIds([selectedMessage.id]);
      setSelectedMessage(null);
    }
  };

  const handleDeleteSelection = () => {
    const selectedMsgs = messages.filter(m => selectedMessageIds.includes(m.id));
    // Also check in mock messages if any
    const allMsgs = [...messages, 
      { id: 'mock1', text: 'Welcome to the CJP Community Chat!', userId: 'mockAdmin1', userName: 'CJP Admin', userAvatar: '', createdAt: new Date(), type: 'text' as const },
      { id: 'mock2', text: 'Please report anyone who breaks the rules.', userId: 'mockAdmin2', userName: 'Moderator', userAvatar: '', createdAt: new Date(Date.now() - 60000), type: 'text' as const },
      { id: 'mock3', text: 'I am so excited to be here! 🎉', userId: 'mockUser3', userName: 'Rahul Kumar', userAvatar: '', createdAt: new Date(Date.now() - 120000), type: 'text' as const }
    ];
    const fullSelected = allMsgs.filter(m => selectedMessageIds.includes(m.id));
    const allMine = fullSelected.every(m => m.userId === user?.id);

    if (allMine) {
      Alert.alert('Delete Messages', '', [
        { text: 'Delete for everyone', onPress: async () => {
          try {
            for (const id of selectedMessageIds) {
              if (!id.startsWith('mock')) await deleteDoc(doc(db, 'chat_room', id));
            }
            setSelectedMessageIds([]);
            showToast('Messages deleted for everyone', 'success');
          } catch(e) {}
        }, style: 'destructive' },
        { text: 'Delete for me', onPress: () => hideSelectedMessages() },
        { text: 'Cancel', style: 'cancel' }
      ]);
    } else {
      Alert.alert('Delete Messages', 'Remove these messages from your view?', [
        { text: 'Delete for me', onPress: () => hideSelectedMessages(), style: 'destructive' },
        { text: 'Cancel', style: 'cancel' }
      ]);
    }
  };

  const hideSelectedMessages = async () => {
    const newHidden = [...hiddenMessages, ...selectedMessageIds];
    setHiddenMessages(newHidden);
    await AsyncStorage.setItem(HIDDEN_MESSAGES_KEY, JSON.stringify(newHidden));
    setSelectedMessageIds([]);
    showToast('Messages removed from view', 'success');
  };

  useEffect(() => {
    const q = query(collection(db, 'chat_room'), orderBy('createdAt', 'desc'), limit(messageLimit));
    const unsubscribe = onSnapshot(q, { includeMetadataChanges: true }, (snapshot) => {
      const loadedMessages: ChatMessage[] = [];
      snapshot.forEach(doc => {
        loadedMessages.push({ 
          id: doc.id, 
          ...doc.data(),
          isPending: doc.metadata.hasPendingWrites
        } as ChatMessage);
      });
      setMessages(loadedMessages);
    });
    return unsubscribe;
  }, [messageLimit, refreshTrigger]);

  useEffect(() => {
    // Separate listener for the pinned message so it always loads regardless of messageLimit
    const q = query(collection(db, 'chat_room'), where('isPinned', '==', true), limit(1));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const docSnap = snapshot.docs[0];
        setPinnedMessage({ id: docSnap.id, ...docSnap.data() } as ChatMessage);
      } else {
        setPinnedMessage(null);
      }
    });
    return unsubscribe;
  }, []);

  const handleTogglePin = async (msg: ChatMessage) => {
    if (msg.id.startsWith('mock')) {
      showToast('Cannot pin a mock message', 'error');
      return;
    }
    try {
      if (!msg.isPinned) {
        if (pinnedMessage) {
          await updateDoc(doc(db, 'chat_room', pinnedMessage.id), { isPinned: false });
        }
      }
      await updateDoc(doc(db, 'chat_room', msg.id), { isPinned: !msg.isPinned });
      showToast(msg.isPinned ? 'Message unpinned' : 'Message pinned', 'success');
    } catch (e) {
      showToast('Failed to pin message', 'error');
    }
  };

  const handleSendText = async () => {
    const textToSend = inputText.trim();
    if (!textToSend) return;
    if (!isAuthenticated || !user) {
      showToast('Please login to chat', 'error');
      return;
    }
    
    // Local Moderation
    const validation = validateMessage(textToSend);
    if (!validation.isValid) {
      Alert.alert('Warning', validation.reason);
      return;
    }

    setInputText('');
    
    try {
      await addDoc(collection(db, 'chat_room'), {
        text: textToSend,
        userId: user.id,
        userName: user.fullName || 'Anonymous',
        userAvatar: user.profilePhoto || '',
        createdAt: serverTimestamp(),
        type: 'text'
      });
      flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to send message');
      setInputText(textToSend); // restore on fail
    }
  };

  const handleSendPoll = async () => {
    if (!pollQuestion.trim() || pollOptions.some(o => !o.trim())) {
      showToast('Please fill out the poll completely', 'error');
      return;
    }
    if (!isAuthenticated || !user) {
      showToast('Please login to chat', 'error');
      return;
    }
    
    const localValidationQ = validateMessage(pollQuestion);
    if (!localValidationQ.isValid) {
      Alert.alert('Warning', localValidationQ.reason);
      return;
    }
    for (const opt of pollOptions) {
      const localValidationOpt = validateMessage(opt);
      if (!localValidationOpt.isValid) {
        Alert.alert('Warning', localValidationOpt.reason);
        return;
      }
    }
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'chat_room'), {
        text: '',
        userId: user.id,
        userName: user.fullName || 'Anonymous',
        userAvatar: user.profilePhoto || '',
        createdAt: serverTimestamp(),
        type: 'poll',
        poll: {
          question: pollQuestion.trim(),
          options: pollOptions.map(opt => ({ text: opt.trim(), votes: [] }))
        }
      });
      setIsPollMode(false);
      setPollQuestion('');
      setPollOptions(['', '']);
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to send poll');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVote = async (messageId: string, optionIndex: number) => {
    if (!isAuthenticated || !user) {
      showToast('Please login to vote', 'error');
      return;
    }
    try {
      const msg = messages.find(m => m.id === messageId);
      if (!msg || msg.type !== 'poll' || !msg.poll) return;

      const newOptions = msg.poll.options.map((opt, idx) => {
        const votes = (opt.votes || []).filter(id => id !== user.id);
        if (idx === optionIndex) votes.push(user.id);
        return { ...opt, votes };
      });

      await updateDoc(doc(db, 'chat_room', messageId), {
        'poll.options': newOptions
      });
    } catch (e) {
      showToast('Failed to vote', 'error');
    }
  };

  const handleSaveSharedCard = async (card: NonNullable<ChatMessage['sharedCard']>) => {
    if (!isAuthenticated) {
      showToast('Please login to save', 'error');
      return;
    }
    const { toggleSavedItem, user } = useAuthStore.getState();
    const isSaved = user?.savedItems?.some((i: any) => i.id === card.id);
    await toggleSavedItem({
      id: card.id,
      type: card.cardType,
      title: card.title,
      imageUrl: card.imageUrl || '',
      savedAt: new Date().toISOString(),
      authorName: card.authorName || 'Unknown',
    });
    showToast(isSaved ? 'Removed from Saved' : 'Saved to Profile', 'success');
  };

  const navigateToSharedCard = (card: NonNullable<ChatMessage['sharedCard']>) => {
    if (card.cardType === 'post') navigation.navigate('PostDetail', { postId: card.id });
    else if (card.cardType === 'campaign') navigation.navigate('CampaignDetail', { campaignId: card.id });
    else if (card.cardType === 'event') navigation.navigate('EventDetail', { eventId: card.id });
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isMe = item.userId === user?.id;
    const isSelected = selectedMessageIds.includes(item.id);
    return (
      <View style={[styles.messageWrapper, isMe ? styles.messageWrapperMe : null, isSelected && styles.messageWrapperSelected]}>
        {!isMe && <Avatar uri={item.userAvatar} fallback={item.userName} size="sm" />}
        <TouchableOpacity 
          style={[styles.messageBubble, isMe ? styles.messageBubbleMe : null, isSelected && styles.messageBubbleSelected]}
          onLongPress={() => handleMessageLongPress(item)}
          onPress={() => handleMessagePress(item)}
          activeOpacity={0.8}
        >
          {!isMe && <Text style={styles.messageName}>{item.userName}</Text>}
          
          {item.type === 'text' ? (
            <Text style={[styles.messageText, isMe ? styles.messageTextMe : null]}>
              {item.text}
            </Text>
          ) : item.type === 'poll' && item.poll ? (
            <View style={[styles.pollContainer, isMe && styles.pollContainerMe]}>
              <Text style={[styles.pollQuestion, isMe && styles.pollQuestionMe]}>{item.poll.question}</Text>
              {item.poll.options.map((opt, idx) => {
                const totalVotes = item.poll!.options.reduce((sum, o) => sum + (o.votes?.length || 0), 0);
                const pct = totalVotes > 0 ? Math.round(((opt.votes?.length || 0) / totalVotes) * 100) : 0;
                const isSelected = opt.votes.includes(user?.id || '');
                return (
                  <TouchableOpacity 
                    key={idx} 
                    style={[styles.pollOption, isSelected && styles.pollOptionSelected]}
                    onPress={() => handleVote(item.id, idx)}
                  >
                    <View style={[styles.pollFill, { width: `${pct}%` as any }]} />
                    <Text style={[styles.pollOptionText, isSelected && { fontWeight: 'bold' }]}>{opt.text}</Text>
                    <Text style={styles.pollPct}>{pct}%</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : item.type === 'shared_card' && item.sharedCard ? (
            <View>
              {item.text ? <Text style={[styles.messageText, isMe ? styles.messageTextMe : null, { marginBottom: 8 }]}>{item.text}</Text> : null}
              <TouchableOpacity 
                style={styles.sharedCardContainer} 
                onPress={() => navigateToSharedCard(item.sharedCard!)}
                activeOpacity={0.9}
              >
                <View style={styles.sharedCardHeader}>
                  <Ionicons 
                    name={item.sharedCard.cardType === 'post' ? 'document-text' : item.sharedCard.cardType === 'event' ? 'calendar' : 'megaphone'} 
                    size={14} 
                    color={theme.colors.primary} 
                  />
                  <Text style={styles.sharedCardType}>{item.sharedCard.cardType.toUpperCase()}</Text>
                </View>
                <View style={styles.sharedCardBody}>
                  {item.sharedCard.imageUrl ? (
                    <Image source={{ uri: item.sharedCard.imageUrl }} style={styles.sharedCardImage} />
                  ) : null}
                  <View style={styles.sharedCardContent}>
                    <Text style={styles.sharedCardTitle} numberOfLines={2}>{item.sharedCard.title}</Text>
                    <Text style={styles.sharedCardAuthor}>By {item.sharedCard.authorName}</Text>
                  </View>
                </View>
                <TouchableOpacity 
                  style={styles.sharedCardSaveBtn}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleSaveSharedCard(item.sharedCard!);
                  }}
                >
                  <Ionicons name="bookmark-outline" size={16} color={theme.colors.primary} />
                  <Text style={styles.sharedCardSaveText}>Save</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            </View>
          ) : null}
          
          <View style={[styles.timestampContainer, isMe ? styles.timestampContainerMe : null]}>
            <Text style={[styles.timestamp, isMe ? styles.timestampMe : null]}>
              {formatTimeAgo(item.createdAt, t)}
            </Text>
            {isMe && (
              <Ionicons 
                name={item.isPending ? "checkmark-outline" : "checkmark-done-outline"} 
                size={14} 
                color={item.isPending ? "rgba(255,255,255,0.7)" : tickColor} 
                style={{ marginLeft: 4 }}
              />
            )}
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {selectedMessageIds.length > 0 ? (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setSelectedMessageIds([])} style={styles.backButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>{selectedMessageIds.length} Selected</Text>
          </View>
          <TouchableOpacity onPress={handleDeleteSelection} style={styles.infoButton}>
            <Ionicons name="trash-outline" size={24} color={theme.colors.error} />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Community Chat</Text>
            <Text style={styles.headerSubtitle}>Public Room</Text>
          </View>
          <TouchableOpacity onPress={() => setHeaderMenuVisible(true)} style={styles.infoButton}>
            <Ionicons name="ellipsis-vertical" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>
      )}
      
      <ActionMenu
        visible={headerMenuVisible}
        onClose={() => setHeaderMenuVisible(false)}
        title="Chat Options"
        options={[
          {
            id: 'refresh',
            label: 'Refresh',
            icon: 'refresh-outline',
            onPress: () => {
              setRefreshTrigger(prev => prev + 1);
              showToast('Chat Refreshed', 'success');
            }
          },
          {
            id: 'info',
            label: 'Info / Guidelines',
            icon: 'information-circle-outline',
            onPress: () => setShowGuidelines(true)
          },
          {
            id: 'block_list',
            label: 'Block List',
            icon: 'ban-outline',
            isDestructive: true,
            onPress: () => setShowBlockList(true)
          }
        ]}
      />

      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
      {pinnedMessage && !hiddenMessages.includes(pinnedMessage.id) && !blockedUsers.includes(pinnedMessage.userId) && (
        <TouchableOpacity 
          style={styles.pinnedContainer}
          onPress={() => {
            // Check if it's currently loaded
            const idx = messages.findIndex(m => m.id === pinnedMessage.id);
            if (idx >= 0) {
              flatListRef.current?.scrollToIndex({ index: idx, animated: true });
            }
          }}
          activeOpacity={0.8}
        >
      <View style={styles.pinnedLeft}>
        <Ionicons name="pin" size={14} color={theme.colors.primary} />
        <Text style={styles.pinnedTitle}>Pinned Message</Text>
      </View>
      <Text style={styles.pinnedText} numberOfLines={1}>
        {pinnedMessage.type === 'poll' ? `📊 ${pinnedMessage.poll?.question}` : 
         pinnedMessage.type === 'shared_card' ? `🔗 ${pinnedMessage.sharedCard?.title}` : 
         pinnedMessage.text}
      </Text>
    </TouchableOpacity>
      )}

      <FlatList
        ref={flatListRef}
        data={([
          ...messages,
          { id: 'mock1', text: 'Welcome to the CJP Community Chat!', userId: 'mockAdmin1', userName: 'CJP Admin', userAvatar: '', createdAt: new Date(), type: 'text' as const },
          { id: 'mock2', text: 'Please report anyone who breaks the rules.', userId: 'mockAdmin2', userName: 'Moderator', userAvatar: '', createdAt: new Date(Date.now() - 60000), type: 'text' as const },
          { id: 'mock3', text: 'I am so excited to be here! 🎉', userId: 'mockUser3', userName: 'Rahul Kumar', userAvatar: '', createdAt: new Date(Date.now() - 120000), type: 'text' as const }
        ] as ChatMessage[]).filter(m => !blockedUsers.includes(m.userId) && !hiddenMessages.includes(m.id))}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        inverted
        contentContainerStyle={styles.listContent}
        onEndReached={() => setMessageLimit(prev => prev + 20)}
        onEndReachedThreshold={0.5}
      />

        <View style={styles.inputContainer}>
          {isPollMode ? (
            <View style={styles.pollInputWrapper}>
              <View style={styles.pollHeader}>
                <Text style={styles.pollTitle}>Create Poll</Text>
                <TouchableOpacity onPress={() => setIsPollMode(false)}>
                  <Ionicons name="close-circle" size={24} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>
              <TextInput 
                style={styles.pollInput} 
                placeholder="Ask a question..." 
                value={pollQuestion}
                onChangeText={setPollQuestion}
                placeholderTextColor={theme.colors.textSecondary}
              />
              {pollOptions.map((opt, idx) => (
                <TextInput 
                  key={idx}
                  style={styles.pollInput} 
                  placeholder={`Option ${idx + 1}`} 
                  value={opt}
                  onChangeText={(val) => {
                    const newOpts = [...pollOptions];
                    newOpts[idx] = val;
                    setPollOptions(newOpts);
                  }}
                  placeholderTextColor={theme.colors.textSecondary}
                />
              ))}
              {pollOptions.length < 4 && (
                <TouchableOpacity onPress={() => setPollOptions([...pollOptions, ''])} style={styles.addOptionBtn}>
                  <Text style={styles.addOptionText}>+ Add Option</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={styles.sendPollBtn} onPress={handleSendPoll} disabled={isSubmitting}>
                <Text style={styles.sendPollText}>{isSubmitting ? 'Sending...' : 'Send Poll'}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.textInputWrapper}>
              <TouchableOpacity onPress={() => setIsPollMode(true)} style={styles.pollToggleBtn}>
                <Ionicons name="stats-chart" size={24} color={theme.colors.primary} />
              </TouchableOpacity>
              <TextInput
                style={styles.textInput}
                placeholder="Type a message..."
                placeholderTextColor={theme.colors.textSecondary}
                value={inputText}
                onChangeText={setInputText}
                onSubmitEditing={handleSendText}
                returnKeyType="send"
              />
              <TouchableOpacity 
                style={[styles.sendBtn, !inputText.trim() && { opacity: 0.5 }]} 
                onPress={handleSendText}
                disabled={!inputText.trim()}
              >
                <Ionicons name="send" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>

      <Modal
        visible={showGuidelines}
        transparent
        animationType="fade"
        onRequestClose={() => setShowGuidelines(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Community Guidelines</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <TouchableOpacity 
                  onPress={() => setGuidelinesLang(prev => prev === 'en' ? 'hi' : 'en')} 
                  style={{ paddingHorizontal: 8, paddingVertical: 4, backgroundColor: theme.colors.primary + '20', borderRadius: 6 }}
                >
                  <Text style={{ color: theme.colors.primary, fontWeight: 'bold', fontSize: 12 }}>
                    {guidelinesLang === 'en' ? 'हिंदी' : 'English'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowGuidelines(false)}>
                  <Ionicons name="close" size={24} color={theme.colors.text} />
                </TouchableOpacity>
              </View>
            </View>
            <ScrollView style={styles.modalScroll}>
              {guidelinesLang === 'en' ? (
                <>
                  <Text style={styles.modalText}>
                    • This is a public chat room. All your messages and polls are visible to everyone in the community.
                  </Text>
                  <Text style={styles.modalText}>
                    • Abusive, sexual, or offensive language is strictly prohibited. Your messages will be blocked and you may be banned.
                  </Text>
                  <Text style={styles.modalText}>
                    • To protect user privacy and prevent spam, sharing links, URLs, and phone numbers is not allowed.
                  </Text>
                  <Text style={styles.modalText}>
                    • Spamming or sending repeated messages quickly is not allowed.
                  </Text>
                  <Text style={styles.modalText}>
                    • You can long-press a message to Report it or Block the user. Treat others with respect and maintain a safe environment.
                  </Text>
                  <View style={styles.disclaimerBox}>
                    <Text style={[styles.modalText, { fontWeight: 'bold', color: theme.colors.error, marginBottom: 4 }]}>
                      🚨 SECURITY WARNING
                    </Text>
                    <Text style={[styles.modalText, { color: theme.colors.error }]}>
                      Never share OTP, passwords, phone numbers, bank details, home address, pincode, or any other confidential information. If you share this information, you are solely responsible for any consequences. This app is strictly for community support.
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
                      <Text style={styles.modalText}>
                        For more details on how we handle your data, please read our 
                      </Text>
                      <TouchableOpacity hitSlop={8} onPress={() => { setInfoVisible(false); setTimeout(() => navigation.navigate('PrivacyPolicy'), 150); }}>
                        <Text style={[styles.modalText, { textDecorationLine: 'underline', fontWeight: 'bold' }]}>Privacy Policy</Text>
                      </TouchableOpacity>
                      <Text style={styles.modalText}> and </Text>
                      <TouchableOpacity hitSlop={8} onPress={() => { setInfoVisible(false); setTimeout(() => navigation.navigate('TermsAndConditions'), 150); }}>
                        <Text style={[styles.modalText, { textDecorationLine: 'underline', fontWeight: 'bold' }]}>Terms & Conditions</Text>
                      </TouchableOpacity>
                      <Text style={styles.modalText}>.</Text>
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <Text style={styles.modalText}>
                    • यह एक सार्वजनिक चैट रूम है। आपके सभी संदेश और पोल समुदाय के सभी लोगों को दिखाई देंगे।
                  </Text>
                  <Text style={styles.modalText}>
                    • गाली-गलौज, यौन या आपत्तिजनक भाषा सख्त वर्जित है। ऐसे संदेश ब्लॉक कर दिए जाएंगे और आपको बैन किया जा सकता है।
                  </Text>
                  <Text style={styles.modalText}>
                    • गोपनीयता बनाए रखने और स्पैम रोकने के लिए, किसी भी प्रकार के लिंक (URL) या फोन नंबर साझा करने की अनुमति नहीं है।
                  </Text>
                  <Text style={styles.modalText}>
                    • स्पैम करना या एक ही संदेश को बार-बार भेजना मना है।
                  </Text>
                  <Text style={styles.modalText}>
                    • आप किसी संदेश को रिपोर्ट करने या उपयोगकर्ता को ब्लॉक करने के लिए संदेश को थोड़ी देर दबाकर (long-press) रख सकते हैं। दूसरों का सम्मान करें।
                  </Text>
                  <View style={styles.disclaimerBox}>
                    <Text style={[styles.modalText, { fontWeight: 'bold', color: theme.colors.error, marginBottom: 4 }]}>
                      🚨 सुरक्षा चेतावनी
                    </Text>
                    <Text style={[styles.modalText, { color: theme.colors.error }]}>
                      अपना OTP, पासवर्ड, फोन नंबर, बैंक डिटेल्स, पता, पिनकोड या कोई अन्य गोपनीय जानकारी कभी साझा न करें। यदि आप इसे साझा करते हैं, तो इसके लिए आप स्वयं जिम्मेदार होंगे। यह ऐप केवल आपके समर्थन (support) के लिए है।
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
                      <Text style={styles.modalText}>
                        हम आपके डेटा को कैसे सुरक्षित रखते हैं, इस पर अधिक जानकारी के लिए, कृपया हमारी 
                      </Text>
                      <TouchableOpacity hitSlop={8} onPress={() => { setInfoVisible(false); setTimeout(() => navigation.navigate('PrivacyPolicy'), 150); }}>
                        <Text style={[styles.modalText, { textDecorationLine: 'underline', fontWeight: 'bold' }]}>प्राइवेसी पॉलिसी</Text>
                      </TouchableOpacity>
                      <Text style={styles.modalText}> और </Text>
                      <TouchableOpacity hitSlop={8} onPress={() => { setInfoVisible(false); setTimeout(() => navigation.navigate('TermsAndConditions'), 150); }}>
                        <Text style={[styles.modalText, { textDecorationLine: 'underline', fontWeight: 'bold' }]}>नियम एवं शर्तें</Text>
                      </TouchableOpacity>
                      <Text style={styles.modalText}> पढ़ें।</Text>
                    </View>
                  </View>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Block List Modal */}
      <Modal
        visible={showBlockList}
        transparent
        animationType="slide"
        onRequestClose={() => setShowBlockList(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Blocked Users</Text>
              <TouchableOpacity onPress={() => setShowBlockList(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              {blockedUsers.length === 0 ? (
                <Text style={styles.modalText}>You have not blocked anyone.</Text>
              ) : (
                blockedUsers.map(id => (
                  <View key={id} style={styles.blockListItem}>
                    <Text style={[styles.modalText, { flex: 1, marginBottom: 0 }]} numberOfLines={1}>
                      User ID: {id.substring(0, 8)}...
                    </Text>
                    <TouchableOpacity onPress={() => handleUnblockUser(id)} style={styles.unblockBtn}>
                      <Text style={styles.unblockText}>Unblock</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Message Options Bottom Sheet */}
      <Modal
        visible={!!selectedMessage}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedMessage(null)}
      >
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setSelectedMessage(null)}>
          <View style={[styles.bottomSheet, { marginTop: 'auto' }]}>
            <View style={styles.bottomSheetHandle} />
            <Text style={styles.bottomSheetTitle}>Message Options</Text>

            <TouchableOpacity style={styles.sheetOption} onPress={handleSelectMultiple}>
              <Ionicons name="checkmark-circle-outline" size={24} color={theme.colors.primary} />
              <Text style={[styles.sheetOptionText, { color: theme.colors.primary }]}>Select Multiple</Text>
            </TouchableOpacity>
            
            {/* Options for my own message */}
            {selectedMessage && selectedMessage.userId === user?.id && (
              <TouchableOpacity style={styles.sheetOption} onPress={() => { handleDeleteMessage(selectedMessage.id, true); setSelectedMessage(null); }}>
                <Ionicons name="trash-outline" size={24} color={theme.colors.error} />
                <Text style={[styles.sheetOptionText, { color: theme.colors.error }]}>Delete for everyone</Text>
              </TouchableOpacity>
            )}

            {/* Options for other people's messages */}
            {selectedMessage && selectedMessage.userId !== user?.id && (
              <>
                <TouchableOpacity style={styles.sheetOption} onPress={() => { handleReportMessage(selectedMessage.id); setSelectedMessage(null); }}>
                  <Ionicons name="flag-outline" size={24} color={theme.colors.error} />
                  <Text style={[styles.sheetOptionText, { color: theme.colors.error }]}>Report Message</Text>
                </TouchableOpacity>
                {!blockedUsers.includes(selectedMessage.userId) && (
                  <TouchableOpacity style={styles.sheetOption} onPress={() => { handleBlockUser(selectedMessage.userId); setSelectedMessage(null); }}>
                    <Ionicons name="ban-outline" size={24} color={theme.colors.error} />
                    <Text style={[styles.sheetOptionText, { color: theme.colors.error }]}>Block User</Text>
                  </TouchableOpacity>
                )}
              </>
            )}

            {/* Admin options */}
            {/* @ts-ignore */}
            {user?.isAdmin && selectedMessage && (
              <>
                <TouchableOpacity style={styles.sheetOption} onPress={() => { handleTogglePin(selectedMessage); setSelectedMessage(null); }}>
                  <Ionicons name={selectedMessage.isPinned ? "pin" : "pin-outline"} size={24} color={theme.colors.primary} />
                  <Text style={[styles.sheetOptionText, { color: theme.colors.primary }]}>{selectedMessage.isPinned ? 'Unpin Message (Admin)' : 'Pin Message (Admin)'}</Text>
                </TouchableOpacity>
                {selectedMessage.userId !== user?.id && (
                  <>
                    <TouchableOpacity style={styles.sheetOption} onPress={() => { handleDeleteMessage(selectedMessage.id, false); setSelectedMessage(null); }}>
                      <Ionicons name="trash-bin-outline" size={24} color={theme.colors.error} />
                      <Text style={[styles.sheetOptionText, { color: theme.colors.error }]}>Delete Message (Admin)</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.sheetOption} onPress={() => { handleBanUser(selectedMessage.userId); setSelectedMessage(null); }}>
                      <Ionicons name="warning-outline" size={24} color={theme.colors.error} />
                      <Text style={[styles.sheetOptionText, { color: theme.colors.error }]}>Ban User (Admin)</Text>
                    </TouchableOpacity>
                  </>
                )}
              </>
            )}

            <TouchableOpacity style={styles.sheetCancelBtn} onPress={() => setSelectedMessage(null)}>
              <Text style={styles.sheetCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  backButton: {
    marginRight: 16,
  },
  headerTitleContainer: {
    flex: 1,
  },
  infoButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.primary,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  messageWrapper: {
    flexDirection: 'row',
    marginBottom: 12,
    maxWidth: '85%',
  },
  messageWrapperMe: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  messageWrapperSelected: {
    backgroundColor: theme.colors.primary + '15',
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  messageBubble: {
    backgroundColor: theme.colors.surface,
    padding: 12,
    borderRadius: 16,
    borderTopLeftRadius: 4,
    marginLeft: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  messageBubbleSelected: {
    opacity: 0.8,
  },
  messageBubbleMe: {
    backgroundColor: theme.colors.primary,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 4,
    marginLeft: 0,
    marginRight: 8,
    borderWidth: 0,
  },
  messageName: {
    fontSize: 12,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 4,
  },
  messageText: {
    fontSize: 15,
    color: theme.colors.text,
  },
  messageTextMe: {
    color: '#fff',
  },
  timestampContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  timestampContainerMe: {
    alignSelf: 'flex-end',
  },
  timestamp: {
    fontSize: 10,
    color: theme.colors.textSecondary,
  },
  timestampMe: {
    color: 'rgba(255,255,255,0.7)',
  },
  pollContainer: {
    backgroundColor: 'rgba(0,0,0,0.05)',
    padding: 12,
    borderRadius: 8,
    marginTop: 4,
    minWidth: 200,
  },
  pollContainerMe: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  pollQuestion: {
    fontWeight: 'bold',
    marginBottom: 8,
    color: theme.colors.text,
  },
  pollQuestionMe: {
    color: '#fff',
  },
  pollOption: {
    backgroundColor: theme.colors.surface,
    padding: 8,
    borderRadius: 6,
    marginBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  pollOptionSelected: {
    borderColor: theme.colors.primary,
  },
  pollFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: theme.colors.primary + '20',
  },
  pollOptionText: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.text,
  },
  pollPct: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  sharedCardContainer: {
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    width: 240,
    marginTop: 4,
  },
  sharedCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    paddingHorizontal: 8,
    backgroundColor: theme.colors.primary + '15',
    gap: 4,
  },
  sharedCardType: {
    fontSize: 10,
    fontWeight: 'bold',
    color: theme.colors.primary,
  },
  sharedCardBody: {
    flexDirection: 'row',
    padding: 8,
  },
  sharedCardImage: {
    width: 40,
    height: 40,
    borderRadius: 4,
    marginRight: 8,
  },
  sharedCardContent: {
    flex: 1,
    justifyContent: 'center',
  },
  sharedCardTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
    marginBottom: 2,
  },
  sharedCardAuthor: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  sharedCardSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    gap: 4,
  },
  sharedCardSaveText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.primary,
  },
  inputContainer: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    padding: 12,
  },
  textInputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  pollToggleBtn: {
    padding: 8,
    marginRight: 4,
  },
  textInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    backgroundColor: theme.colors.background,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 15,
    color: theme.colors.text,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  pollInputWrapper: {
    backgroundColor: theme.colors.background,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  pollHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  pollTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  pollInput: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
    color: theme.colors.text,
  },
  addOptionBtn: {
    padding: 8,
    alignItems: 'center',
  },
  addOptionText: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  sendPollBtn: {
    backgroundColor: theme.colors.primary,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  sendPollText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  pinnedContainer: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  pinnedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  pinnedTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginLeft: 4,
  },
  pinnedText: {
    fontSize: 14,
    color: theme.colors.textSecondary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    maxHeight: '70%',
    backgroundColor: theme.colors.background,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  modalScroll: {
    flexGrow: 0,
  },
  modalText: {
    fontSize: 14,
    color: theme.colors.text,
    lineHeight: 22,
    marginBottom: 12,
  },
  blockListItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  unblockBtn: {
    backgroundColor: theme.colors.error + '20',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  unblockText: {
    color: theme.colors.error,
    fontWeight: 'bold',
    fontSize: 12,
  },
  bottomSheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
    width: '100%',
  },
  bottomSheetHandle: {
    width: 40,
    height: 4,
    backgroundColor: theme.colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  bottomSheetTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  sheetOptionText: {
    fontSize: 16,
    color: theme.colors.text,
    marginLeft: 12,
  },
  sheetCancelBtn: {
    marginTop: 16,
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 12,
  },
  sheetCancelText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
  },
  disclaimerBox: {
    marginTop: 20,
    backgroundColor: theme.colors.error + '15',
    borderWidth: 1,
    borderColor: theme.colors.error,
    padding: 12,
    borderRadius: 8,
  }
}));

export default ChatRoomScreen;
