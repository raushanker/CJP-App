import React, { useState, memo } from 'react';
import {
  View, Text, Image, Pressable, StyleSheet, Share, Modal, TouchableOpacity,
  TextInput, Alert, FlatList, Dimensions, Platform, type StyleProp, type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { db } from '../../core/firebase';
import { doc, getDoc, deleteDoc, updateDoc, collection, addDoc, serverTimestamp, arrayUnion, arrayRemove, writeBatch, increment } from 'firebase/firestore';
import { submitReport } from '../../core/reportService';
import { makeStyles, useAppTheme } from '../../core/theme';
import { ReportModal } from './ReportModal';
import { useNavigation, NavigationProp } from '@react-navigation/native';
import { RootStackParamList } from '../types';
import type { Post } from '../types';
import { useAuthStore } from '../../store/useAuthStore';

export interface PostCardProps {
  post: Post;
  currentUserId?: string;
  onLike?: (postId: string) => void;
  onComment?: (postId: string) => void;
  onShare?: (postId: string) => void;
  onDelete?: (postId: string) => void;
  style?: StyleProp<ViewStyle>;
}

import { formatTimeAgo } from '../../core/timeUtils';
import { useTranslation } from '../../core/i18n';
import { ActionMenu, ActionMenuItem } from './ActionMenu';
import { showToast } from './Toast';
import { getOptimizedCloudinaryUrl } from '../../core/imageOptimizer';
import Avatar from './Avatar';
import UserName from './UserName';
import { ImageViewer } from './ImageViewer';
import { ShareToChatModal } from './ShareToChatModal';

export const PostCard = memo(({
  post, currentUserId = '', onLike, onComment, onShare, onDelete, style,
}: PostCardProps) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const { user, isAuthenticated } = useAuthStore();
  const effectiveUserId = currentUserId || user?.id || '';

  const isLiked = post.likes?.includes(effectiveUserId) || false;
  const [localLiked, setLocalLiked] = useState(isLiked);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);
  const [localLikeCount, setLocalLikeCount] = useState(post.likes?.length || 0);
  const { width: screenWidth } = Dimensions.get('window');

  const [reportVisible, setReportVisible] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [chatShareVisible, setChatShareVisible] = useState(false);
  const { t } = useTranslation();

  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  
  const [editMode, setEditMode] = useState(false);
  const [editedContent, setEditedContent] = useState(post.content);
  const [isSaving, setIsSaving] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  // Poll state
  const [localPoll, setLocalPoll] = useState(post.poll);
  const [isRevoting, setIsRevoting] = useState(false);
  const hasVoted = localPoll?.options.some(opt => opt.votes?.includes(effectiveUserId)) && !isRevoting;

  // Scalable likes: check subcollection instead of array on mount
  React.useEffect(() => {
    if (!isAuthenticated || !effectiveUserId) return;
    const checkLiked = async () => {
      try {
        const likeDoc = await getDoc(doc(db, 'posts', post.id, 'likes', effectiveUserId));
        if (likeDoc.exists()) {
          setLocalLiked(true);
        }
      } catch (err) {
        // Ignore read errors gracefully
      }
    };
    // Only check if it wasn't already determined by the array (backward compatibility)
    if (!localLiked) {
      checkLiked();
    }
  }, [post.id, isAuthenticated, effectiveUserId]);

  const handleLike = async () => {
    if (!isAuthenticated) {
      showToast('Please login 1st', 'error');
      return;
    }
    const isNowLiked = !localLiked;
    setLocalLiked(isNowLiked);
    setLocalLikeCount(prev => isNowLiked ? prev + 1 : prev - 1);
    
    // Call the callback if provided, but we handle the DB update here
    onLike?.(post.id);

    try {
      const batch = writeBatch(db);
      const postRef = doc(db, 'posts', post.id);
      const likeRef = doc(db, 'posts', post.id, 'likes', effectiveUserId);

      if (isNowLiked) {
        batch.set(likeRef, { timestamp: serverTimestamp() });
        batch.update(postRef, { likesCount: increment(1) });
      } else {
        batch.delete(likeRef);
        batch.update(postRef, { likesCount: increment(-1) });
      }
      
      await batch.commit();
    } catch (e) {
      // Revert if failed
      console.error('Like update failed: ', e);
      setLocalLiked(!isNowLiked);
      setLocalLikeCount(prev => !isNowLiked ? prev + 1 : prev - 1);
      showToast('Failed to update like: ' + (e.message || 'Unknown'), 'error');
    }
  };

  const handleShare = async () => {
    if (onShare) {
      onShare(post.id);
    } else {
      const url = `https://play.google.com/store/apps/details?id=cockroachjantaparty.app`;
      await Share.share({
        message: `${post.content.substring(0, 100)}${post.content.length > 100 ? '...' : ''}\n\nRead more on the CJP App:\n${url}`,
        url: url,
      });
    }
  };

  const handleOptionsPress = () => {
    setMenuVisible(true);
  };

  const handleVote = async (optionIndex: number) => {
    if (!isAuthenticated) {
      showToast('Please login 1st', 'error');
      return;
    }
    if (!localPoll) return;

    // Optimistic update
    const newOptions = localPoll.options.map((opt, idx) => {
      // Remove user from all options
      const votes = (opt.votes || []).filter(id => id !== effectiveUserId);
      // Add to selected option
      if (idx === optionIndex) votes.push(effectiveUserId);
      return { ...opt, votes };
    });

    setLocalPoll({ ...localPoll, options: newOptions });
    setIsRevoting(false);

    try {
      await updateDoc(doc(db, 'posts', post.id), {
        'poll.options': newOptions
      });
      showToast(t('Vote recorded'), 'success');
    } catch (e) {
      // Revert on failure
      setLocalPoll(post.poll);
      showToast(t('Failed to record vote'), 'error');
    }
  };

  const isSaved = user?.savedItems?.some(i => i.id === post.id);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      showToast('Please login 1st', 'error');
      return;
    }
    const { toggleSavedItem } = useAuthStore.getState();
    await toggleSavedItem({
      id: post.id,
      type: 'post',
      title: post.content?.slice(0, 100) || 'Post',
      imageUrl: post.images?.[0],
      savedAt: new Date().toISOString(),
      authorName: post.authorName,
    });
    showToast(isSaved ? t('Removed from Saved') : t('Saved'), 'success');
  };

  const getMenuOptions = (): ActionMenuItem[] => {
    const options: ActionMenuItem[] = [];
    const isAdmin = user?.isAdmin;
    
    if (effectiveUserId === post.authorId) {
      options.push({ label: t('Edit'), onPress: () => setEditMode(true) });
      options.push({ label: t('Delete'), isDestructive: true, onPress: handleDeletePost });
    } else {
      options.push({ label: isSaved ? t('Unsave') : t('Save'), onPress: handleToggleSave });
      options.push({ label: t('Report'), isDestructive: true, onPress: () => setReportVisible(true) });
      if (isAdmin) {
        options.push({ label: t('Delete (Admin)'), isDestructive: true, onPress: handleDeletePost });
      }
    }

    if (localPoll && localPoll.options.some(opt => opt.votes?.includes(effectiveUserId))) {
      options.push({
        label: t('Revote'),
        onPress: () => {
          setIsRevoting(true);
          setMenuVisible(false);
        }
      });
    }
    
    return options;
  };

  const handleDeletePost = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(t('Are you sure you want to delete this post?'));
      if (confirmed) {
        deleteDoc(doc(db, 'posts', post.id))
          .then(() => {
            showToast('Successfully deleted', 'success');
            onDelete?.(post.id);
          })
          .catch(() => showToast('Could not delete post', 'error'));
      }
    } else {
      Alert.alert(t('Delete Post'), t('Are you sure you want to delete this post?'), [
        { text: t('Cancel'), style: 'cancel' },
        { 
          text: t('Delete'), 
          style: 'destructive', 
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'posts', post.id));
              showToast('Successfully deleted', 'success');
              onDelete?.(post.id);
            } catch (e) {
              showToast('Could not delete post', 'error');
            }
          }
        }
      ]);
    }
  };

  const handleSaveEdit = async () => {
    if (!editedContent.trim()) return;
    setIsSaving(true);
    try {
      await updateDoc(doc(db, 'posts', post.id), {
        content: editedContent.trim()
      });
      post.content = editedContent.trim(); // optimistic
      setEditMode(false);
    } catch (e) {
      Alert.alert('Error', 'Could not update post.');
    } finally {
      setIsSaving(false);
    }
  };

  const isValidImage = (url: any) => typeof url === 'string' && url.trim() !== '' && (url.startsWith('https://') || url.startsWith('data:'));
  const validImages = post.images?.filter(isValidImage) || [];

  return (
    <View style={[styles.card, style]} collapsable={false}>
      {/* Header */}
      <View style={styles.header}>
        <Avatar 
          uri={post.authorPhoto} 
          userId={post.authorId} 
          fallback={post.authorName} 
          style={styles.avatar} 
        />
        <View style={styles.meta}>
          <UserName userId={post.authorId} fallbackName={post.authorName} style={styles.authorName} />
          <Text style={styles.timestamp}>{formatTimeAgo(post.createdAt, t)}</Text>
        </View>
        {isAuthenticated && (
          <Pressable onPress={handleOptionsPress} hitSlop={10}>
            <Ionicons name="ellipsis-horizontal" size={18} color={theme.colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* Content */}
      {editMode ? (
        <View style={styles.editWrapper}>
          <TextInput 
            style={styles.editInput} 
            value={editedContent} 
            onChangeText={setEditedContent} 
            multiline 
            autoFocus
          />
          <View style={styles.editActions}>
            <TouchableOpacity onPress={() => { setEditMode(false); setEditedContent(post.content); }}>
              <Text style={styles.editCancelText}>{t('Cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSaveEdit} disabled={isSaving}>
              <Text style={[styles.editSaveText, isSaving && { opacity: 0.5 }]}>
                {isSaving ? t('Saving...') : t('Save')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : !!post.content && (
        <View style={styles.contentWrapper}>
          <Text style={styles.content} numberOfLines={isExpanded ? undefined : 3}>
            {post.content}
          </Text>
          {post.content && post.content.length > 120 && (
            <Pressable onPress={() => setIsExpanded(!isExpanded)} style={styles.readMoreBtn}>
              <Text style={styles.readMoreText}>{isExpanded ? 'Show less' : 'Read more'}</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Images or Video */}
      {/* Images or Video */}
      {(() => {
        const extractVideoId = (url: string) => {
          const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))((\w|-){11})/);
          return match ? match[1] : null;
        };
        const videoId = (post.videoLink ? extractVideoId(post.videoLink) : null) || extractVideoId(post.content);
        if (videoId) {
          const { YoutubePlayer } = require('./YoutubePlayer');
          return (
            <View style={{ width: '100%', backgroundColor: 'black', borderRadius: theme.borderRadius.sm, overflow: 'hidden', marginBottom: theme.spacing.sm }}>
              <YoutubePlayer height={200} videoId={videoId} />
            </View>
          );
        }
        return null;
      })() || (validImages.length > 0 ? (
        <View style={styles.imageGrid}>
          {validImages.slice(0, 4).map((img, idx) => (
            <Pressable key={idx} style={[styles.imageItem, validImages.length === 1 && styles.imageFull]} onPress={() => setSelectedImageIndex(idx)}>
              <Image source={{ uri: getOptimizedCloudinaryUrl(img, 600) }} style={styles.image} />
              {idx === 3 && validImages.length > 4 && (
                <View style={styles.imageOverlay}>
                  <Text style={styles.imageOverlayText}>+{validImages.length - 4}</Text>
                </View>
              )}
            </Pressable>
          ))}
        </View>
      ) : null)}

      {/* Poll */}
      {localPoll && (
        <View style={styles.pollContainer}>
          <Text style={styles.pollQuestion}>{localPoll.question}</Text>
          {localPoll.options.map((opt, idx) => {
            const totalVotes = localPoll.options.reduce((sum, o) => sum + (o.votes?.length || 0), 0);
            const pct = totalVotes > 0 ? Math.round(((opt.votes?.length || 0) / totalVotes) * 100) : 0;
            const isSelected = opt.votes.includes(effectiveUserId) && !isRevoting;
            
            return (
              <Pressable 
                key={idx} 
                style={[
                  styles.pollOption, 
                  isSelected && { borderColor: theme.colors.primary, borderWidth: 1 }
                ]}
                onPress={() => !hasVoted && handleVote(idx)}
              >
                {hasVoted && <View style={[styles.pollFill, { width: `${pct}%` as any }]} />}
                <Text style={[styles.pollOptionText, isSelected && { fontWeight: '700' }]}>{opt.text}</Text>
                {hasVoted && <Text style={styles.pollPct}>{pct}%</Text>}
              </Pressable>
            );
          })}
        </View>
      )}

      <ActionMenu 
        visible={menuVisible} 
        onClose={() => setMenuVisible(false)} 
        options={getMenuOptions()} 
        title={t('Post Options')}
      />

      {/* Footer */}
      <View style={styles.actions}>
        <Pressable style={styles.action} onPress={handleLike}>
          <Ionicons
            name={localLiked ? 'heart' : 'heart-outline'}
            size={20}
            color={localLiked ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text style={[styles.actionText, localLiked && { color: theme.colors.primary }]}>
            {localLikeCount}
          </Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => {
          if (!isAuthenticated) {
            showToast('Please login 1st', 'error');
            return;
          }
          if (onComment) {
            onComment(post.id);
          } else {
            navigation.navigate('PostDetail', { postId: post.id });
          }
        }}>
          <Ionicons name="chatbubble-outline" size={20} color={theme.colors.textSecondary} />
          <Text style={styles.actionText}>{post.comments?.length || 0}</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={() => setChatShareVisible(true)}>
          <Ionicons name="chatbubbles-outline" size={20} color={theme.colors.textSecondary} />
          <Text style={styles.actionText}>Chat</Text>
        </Pressable>
        <Pressable style={styles.action} onPress={handleShare}>
          <Ionicons name="share-social-outline" size={20} color={theme.colors.textSecondary} />
          <Text style={styles.actionText}>Share</Text>
        </Pressable>
      </View>

      <ReportModal
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        onSubmit={async (reason, details) => {
          try {
            await submitReport({
              targetId: post.id,
              targetType: 'post',
              reason,
              details,
            });
          } catch (error) {
            console.error('Error submitting report:', error);
            showToast('Failed to submit report. Please try again.', 'error');
          }
        }}
      />

      {/* Image Viewer Modal */}
      <ImageViewer 
        images={validImages.map(img => getOptimizedCloudinaryUrl(img, 1200)).filter(Boolean) as string[]}
        imageIndex={selectedImageIndex || 0}
        visible={selectedImageIndex !== null}
        onRequestClose={() => setSelectedImageIndex(null)}
      />

      <ShareToChatModal
        visible={chatShareVisible}
        onClose={() => setChatShareVisible(false)}
        cardId={post.id}
        cardType="post"
        title={post.content}
        imageUrl={validImages[0] ? getOptimizedCloudinaryUrl(validImages[0], 400) : undefined}
        authorName={post.authorName}
      />
    </View>
  );
});




const useStyles = makeStyles((theme) => StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface, borderRadius: theme.borderRadius.lg,
    borderWidth: 1, borderColor: theme.colors.border, marginBottom: theme.spacing.sm,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row', alignItems: 'center',
    padding: theme.spacing.md, gap: theme.spacing.sm,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: theme.colors.primary + '33', alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    // @ts-ignore
    display: 'flex',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: theme.colors.primary, fontWeight: 'bold', fontSize: 16 },
  meta: { flex: 1 },
  authorName: { color: theme.colors.text, fontWeight: '600', fontSize: 14 },
  timestamp: { color: theme.colors.textSecondary, fontSize: 12, marginTop: 1 },
  contentWrapper: { marginBottom: theme.spacing.sm },
  content: { color: theme.colors.text, fontSize: 15, lineHeight: 22, paddingHorizontal: theme.spacing.md },
  readMoreBtn: { paddingHorizontal: theme.spacing.md, paddingTop: 4 },
  readMoreText: { color: theme.colors.primary, fontWeight: '600', fontSize: 14 },
  editWrapper: { paddingHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm },
  editInput: { backgroundColor: theme.colors.background, color: theme.colors.text, fontSize: 15, padding: theme.spacing.sm, borderRadius: theme.borderRadius.sm, borderWidth: 1, borderColor: theme.colors.border, minHeight: 80 },
  editActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 16, marginTop: 8 },
  editCancelText: { color: theme.colors.textSecondary, fontWeight: '600' },
  editSaveText: { color: theme.colors.primary, fontWeight: 'bold' },
  imageGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    marginHorizontal: theme.spacing.md, gap: 3, marginBottom: theme.spacing.sm,
  },
  imageItem: { width: '48%', aspectRatio: 1, borderRadius: theme.borderRadius.sm, overflow: 'hidden', position: 'relative' },
  imageFull: { width: '100%', aspectRatio: 16 / 9 },
  image: { width: '100%', height: '100%' },
  imageOverlay: {
    ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center', justifyContent: 'center', borderRadius: theme.borderRadius.sm,
  },
  imageOverlayText: { color: '#FFF', fontSize: 24, fontWeight: 'bold' },
  playIconOverlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: theme.borderRadius.sm,
  },
  pollContainer: { marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm, gap: theme.spacing.xs },
  pollQuestion: { color: theme.colors.text, fontWeight: '600', fontSize: 14, marginBottom: theme.spacing.xs },
  pollOption: {
    height: 40, borderRadius: theme.borderRadius.sm, backgroundColor: theme.colors.border,
    overflow: 'hidden', flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: theme.spacing.sm, position: 'relative',
  },
  pollFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: theme.colors.primary + '33' },
  pollOptionText: { flex: 1, color: theme.colors.text, fontSize: 13 },
  pollPct: { color: theme.colors.primary, fontSize: 12, fontWeight: '700' },
  actions: {
    flexDirection: 'row', borderTopWidth: 1, borderTopColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm, gap: theme.spacing.lg,
  },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { color: theme.colors.textSecondary, fontSize: 13 },
  imageViewerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center', alignItems: 'center' },
  imageViewerImg: { width: '100%', height: '80%' },
  imageViewerCloseBtn: { position: 'absolute', top: 50, right: 20, zIndex: 10, padding: 8 },
  imageNavBtn: { position: 'absolute', top: '50%', zIndex: 10, padding: 8, marginTop: -24, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 24 },
}));

export default PostCard;
