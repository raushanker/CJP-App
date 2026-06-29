import React, { useEffect, useState, useRef } from 'react';
import {
  View, Text, StyleSheet, Pressable, TextInput, KeyboardAvoidingView, Platform,
  Alert, FlatList, ActivityIndicator, Image, TouchableOpacity,
  ListRenderItemInfo
} from 'react-native';
import { useRoute, useNavigation, RouteProp, NavigationProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { db } from '../../../core/firebase';
import { doc, onSnapshot, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { makeStyles, useAppTheme } from '../../../core/theme';
import { useAuthStore } from '../../../store/useAuthStore';
import { useTranslation } from '../../../core/i18n';
import type { RootStackParamList, Post, Comment } from '../../../shared/types';
import { PostCard } from '../../../shared/components/PostCard';
import { NotFoundView } from '../../../shared/components/NotFoundView';
import Avatar from '../../../shared/components/Avatar';
import UserName from '../../../shared/components/UserName';
import { ActionMenu, ActionMenuItem } from '../../../shared/components/ActionMenu';

type PostDetailRouteProp = RouteProp<RootStackParamList, 'PostDetail'>;
type PostDetailNavProp = NavigationProp<RootStackParamList>;

import { formatTimeAgo } from '../../../core/timeUtils';

export const PostDetailScreen: React.FC = () => {
  const route = useRoute<PostDetailRouteProp>();
  const navigation = useNavigation<PostDetailNavProp>();
  const { postId } = route.params;
  
  const theme = useAppTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const user = useAuthStore(state => state.user);

  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [isNotFound, setIsNotFound] = useState(false);

  // Comment input state
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Edit mode state
  const [editCommentId, setEditCommentId] = useState<string | null>(null);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [commentMenuVisible, setCommentMenuVisible] = useState(false);
  const [commentMenuOptions, setCommentMenuOptions] = useState<ActionMenuItem[]>([]);
  
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'posts', postId), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.isHidden) {
          // Post was auto-hidden by moderation (50+ reports)
          setIsNotFound(true);
        } else {
          setPost({ id: docSnap.id, ...data } as Post);
        }
      } else {
        setIsNotFound(true);
      }
      setLoading(false);
    }, (error) => {
      console.error(error);
      setIsNotFound(true);
      setLoading(false);
    });

    return () => unsub();
  }, [postId]);

  const handleSubmit = async () => {
    if (!user) {
      Alert.alert('Login Required', 'You must be logged in to comment.');
      return;
    }
    const trimmed = inputText.trim();
    if (!trimmed) return;
    if (!post) return;

    setIsSubmitting(true);
    try {
      if (editCommentId) {
        // Find the old comment
        const oldComment = post.comments.find(c => c.id === editCommentId);
        if (oldComment) {
          const newComment = { ...oldComment, content: trimmed };
          // To update, we can replace the entire array or do remove/union.
          // Replacing the entire array ensures order is kept perfectly without timestamps messing up
          const updatedComments = post.comments.map(c => c.id === editCommentId ? newComment : c);
          
          await updateDoc(doc(db, 'posts', post.id), {
            comments: updatedComments
          });
        }
        setEditCommentId(null);
      } else {
        // Create new comment
        const commentObj: Comment = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          userId: user.id,
          userName: user.fullName || 'User',
          userPhoto: user.profilePhoto || '',
          content: trimmed,
          createdAt: new Date().toISOString()
        };
        await updateDoc(doc(db, 'posts', post.id), {
          comments: arrayUnion(commentObj)
        });
      }
      setInputText('');
    } catch (e) {
      Alert.alert('Error', 'Could not save comment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommentOptions = (comment: Comment) => {
    const isCommentAuthor = user?.id === comment.userId;
    const isPostOwner = user?.id === post?.authorId;
    const isAdmin = user?.isAdmin;

    const options: ActionMenuItem[] = [];

    if (isCommentAuthor) {
      options.push({ label: 'Edit', onPress: () => {
        setEditCommentId(comment.id);
        setInputText(comment.content);
        inputRef.current?.focus();
      } });
    }

    if (isCommentAuthor || isPostOwner || isAdmin) {
      options.push({ label: 'Delete', isDestructive: true, onPress: () => {
        const deleteComment = async () => {
          try {
            const updatedComments = post?.comments?.filter(c => c.id !== comment.id) || [];
            await updateDoc(doc(db, 'posts', postId), {
              comments: updatedComments
            });
          } catch(e) {
            Alert.alert('Error', 'Could not delete comment.');
          }
        };

        if (Platform.OS === 'web') {
          const confirmed = window.confirm('Are you sure you want to delete this comment?');
          if (confirmed) {
            deleteComment();
          }
        } else {
          Alert.alert('Delete Comment', 'Are you sure you want to delete this comment?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Delete', style: 'destructive', onPress: deleteComment }
          ]);
        }
      } });
    }

    if (!isCommentAuthor) {
      options.push({ label: 'Report', onPress: () => {
        Alert.alert('Reported', 'This comment has been reported for review.');
      } });
    }

    setCommentMenuOptions(options);
    setCommentMenuVisible(true);
  };

  const renderComment = ({ item }: ListRenderItemInfo<Comment>) => {    return (
      <View style={styles.commentItem}>
        <View style={styles.commentAvatar}>
          <Avatar 
            uri={item.userPhoto}
            userId={item.userId}
            fallback={item.userName}
            style={styles.commentAvatarImg}
          />
        </View>
        
        <View style={styles.commentContent}>
          <View style={styles.commentBubble}>
            <View style={styles.commentHeaderRow}>
              <UserName userId={item.userId} fallbackName={item.userName} style={styles.commentAuthorName} />
              <TouchableOpacity onPress={() => handleCommentOptions(item)} hitSlop={10} style={styles.moreButton}>
                <Ionicons name="ellipsis-horizontal" size={16} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.commentText}>{item.content}</Text>
          </View>
          <View style={styles.commentFooterRow}>
            <Text style={styles.commentTimestamp}>{formatTimeAgo(item.createdAt, t)}</Text>
          </View>
        </View>
      </View>
    );
  };

  if (isNotFound) {
    return <NotFoundView title="Post Not Found" message="This post may have been deleted or doesn't exist." />;
  }

  if (loading || !post) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  if (!post) return null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['left', 'right']}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {t('Post')}
        </Text>
        <View style={styles.placeholder} />
      </View>

      <KeyboardAvoidingView 
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <View style={styles.container}>
        <FlatList
          data={post.comments}
          keyExtractor={item => item.id}
          renderItem={renderComment}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <View style={styles.postCardWrapper}>
              <PostCard 
                post={post} 
                currentUserId={user?.id}
                onComment={() => inputRef.current?.focus()}
              />
              <View style={styles.divider} />
              <Text style={styles.commentsTitle}>{t('Comment')} ({post.comments.length})</Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>No comments yet. Be the first to reply!</Text>
            </View>
          }
        />

        {/* Comment Input */}
        <View style={[styles.inputContainer, { paddingBottom: isInputFocused ? 16 : Math.max(insets.bottom, 16) }]}>
          {editCommentId && (
            <View style={styles.editModeBanner}>
              <Text style={styles.editModeText}>Editing Comment...</Text>
              <TouchableOpacity onPress={() => { setEditCommentId(null); setInputText(''); }}>
                <Ionicons name="close-circle" size={20} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={styles.textInput}
              placeholder="Write a comment..."
              placeholderTextColor={theme.colors.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              onSubmitEditing={handleSubmit}
              blurOnSubmit={false}
              multiline={false}
              autoCapitalize="sentences"
            />
            <View style={styles.emojiGroup}>
              <TouchableOpacity onPress={() => setInputText(prev => prev + '👍')}>
                <Text style={styles.emojiSmall}>👍</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setInputText(prev => prev + '❤️')}>
                <Text style={styles.emojiSmall}>❤️</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity 
              style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting || !inputText.trim() || inputText.length > 500}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Ionicons name="send" size={18} color="#FFF" />
              )}
            </TouchableOpacity>
          </View>
          {inputText.length > 500 && (
            <Text style={[styles.charCount, { color: theme.colors.error }]}>
              {inputText.length}/500 (Limit exceeded)
            </Text>
          )}
        </View>
        </View>
        <ActionMenu 
          visible={commentMenuVisible} 
          onClose={() => setCommentMenuVisible(false)} 
          options={commentMenuOptions}
          title="Comment Options"
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const useStyles = makeStyles((theme) => StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center'
  },
  header: {
    backgroundColor: theme.colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    flex: 1,
    color: '#FFF',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  placeholder: {
    width: 32, // to balance the back button
  },
  listContent: {
    paddingBottom: 24,
  },
  postCardWrapper: {
    padding: 16,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: 16,
  },
  commentsTitle: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
  },
  commentItem: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    overflow: 'hidden',
  },
  commentAvatarImg: {
    width: '100%',
    height: '100%',
  },
  commentAvatarText: {
    color: theme.colors.text,
    fontWeight: 'bold',
    fontSize: 14,
  },
  commentContent: {
    flex: 1,
  },
  commentBubble: {
    backgroundColor: theme.colors.surface,
    padding: 12,
    borderRadius: 16,
    borderTopLeftRadius: 4,
  },
  commentHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  commentAuthorName: {
    color: theme.colors.text,
    fontWeight: 'bold',
    fontSize: 13,
  },
  moreButton: {
    padding: 2,
  },
  commentText: {
    color: theme.colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  commentFooterRow: {
    flexDirection: 'row',
    marginTop: 4,
    paddingHorizontal: 4,
  },
  commentTimestamp: {
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
  inputContainer: {
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  editModeBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: theme.colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  editModeText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  emojiGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 4,
    marginBottom: 10,
  },
  emojiSmall: {
    fontSize: 20,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  textInput: {
    flex: 1,
    backgroundColor: theme.colors.background,
    color: theme.colors.text,
    minHeight: 40,
    maxHeight: 120,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    marginRight: 10,
    fontSize: 15,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  charCount: {
    alignSelf: 'flex-end',
    color: theme.colors.textSecondary,
    fontSize: 10,
    marginTop: 4,
    marginRight: 50,
  }
}));

export default PostDetailScreen;
