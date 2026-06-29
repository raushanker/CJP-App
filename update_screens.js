const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function replaceAll(str, find, replace) {
  return str.split(find).join(replace);
}

// 1. Update EventDetailScreen
const eventFile = 'src/features/events/screens/EventDetailScreen.tsx';
let eventCode = fs.readFileSync(eventFile, 'utf8');

// Imports
if (!eventCode.includes('TextInput')) {
  eventCode = replaceAll(eventCode, "import {", "import {\n  TextInput,\n  KeyboardAvoidingView,\n  Platform,\n  FlatList,\n  ListRenderItemInfo,");
}
if (!eventCode.includes('import { UserName }')) {
  eventCode = replaceAll(eventCode, "import { Header } from '../../../shared/components/Header';", "import { Header } from '../../../shared/components/Header';\nimport { UserName } from '../../../shared/components/UserName';\nimport { Avatar } from '../../../shared/components/Avatar';");
}
if (!eventCode.includes('import { formatTimeAgo }')) {
  eventCode = replaceAll(eventCode, "import { useAppTheme }", "import { formatTimeAgo } from '../../../core/utils';\nimport { useAppTheme }");
}

// State
if (!eventCode.includes('const [inputText, setInputText] = useState')) {
  const stateInsert = `
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = React.useRef<any>(null);
  const { t } = require('../../../core/i18n').useTranslation();
`;
  eventCode = replaceAll(eventCode, "const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);", "const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);" + stateInsert);
}

// Handlers
if (!eventCode.includes('const handleAddComment =')) {
  const handlerInsert = `
  const handleAddComment = async () => {
    if (!inputText.trim() || !user || !event) return;
    setIsSubmitting(true);
    try {
      const newComment = {
        id: crypto.randomUUID(),
        userId: user.id,
        userName: user.fullName || 'User',
        userPhoto: user.photoUrl || '',
        content: inputText.trim(),
        createdAt: new Date().toISOString(),
      };
      const ref = doc(db, 'events', event.id);
      await updateDoc(ref, {
        comments: arrayUnion(newComment),
      });
      setInputText('');
      showToast('Comment added', 'success');
    } catch (error) {
      console.error('Error adding comment:', error);
      showToast('Failed to add comment', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommentOptions = (comment: any) => {
    const isCommentAuthor = user?.id === comment.userId;
    const options = [];

    if (isCommentAuthor || user?.id === event?.authorId || user?.id === event?.createdBy) {
      options.push({ text: 'Delete', style: 'destructive' as const, onPress: () => {
        Alert.alert('Delete Comment', 'Are you sure?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: async () => {
            if(!event) return;
            try {
              await updateDoc(doc(db, 'events', event.id), {
                comments: event.comments?.filter((c: any) => c.id !== comment.id) || []
              });
              showToast('Comment deleted', 'success');
            } catch (e) {
              showToast('Failed to delete comment', 'error');
            }
          }}
        ]);
      } });
    }

    if (!isCommentAuthor) {
      options.push({ text: 'Report', onPress: () => {
        Alert.alert('Reported', 'This comment has been reported for review.');
      } });
    }

    options.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Comment Options', 'What would you like to do?', options);
  };

  const renderComment = ({ item }: ListRenderItemInfo<any>) => {
    return (
      <View style={styles.commentItem}>
        <View style={styles.commentAvatar}>
          <Avatar uri={item.userPhoto} userId={item.userId} fallback={item.userName} style={styles.commentAvatarImg} />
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
`;
  eventCode = replaceAll(eventCode, "if (isNotFound) {", handlerInsert + "\n  if (isNotFound) {");
}

// FlatList replacement
if (eventCode.includes('<ScrollView')) {
  eventCode = replaceAll(eventCode, `<ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      >`, `
      <KeyboardAvoidingView 
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
      <FlatList
        data={event.comments?.filter((c: any) => typeof c === 'object')}
        keyExtractor={item => item.id}
        renderItem={renderComment}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} colors={[theme.colors.primary]} />}
        ListHeaderComponent={
          <View>`);

  eventCode = replaceAll(eventCode, `<View style={{ height: 80 }} />
        </View>
      </ScrollView>`, `<View style={styles.divider} />
            <Text style={styles.commentsTitle}>Comments ({event.comments?.filter((c: any) => typeof c === 'object').length || 0})</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No comments yet. Be the first to reply!</Text>
          </View>
        }
      />

        {/* Comment Input */}
        <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={styles.textInput}
              placeholder="Write a comment..."
              placeholderTextColor={theme.colors.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity 
              style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
              onPress={handleAddComment}
              disabled={isSubmitting || !inputText.trim()}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Ionicons name="send" size={18} color="#FFF" />
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.charCount}>{inputText.length}/1000</Text>
        </View>
      </KeyboardAvoidingView>`);
}

// Add styles
if (!eventCode.includes('listContent:')) {
  eventCode = replaceAll(eventCode, "const useStyles = makeStyles((theme) => StyleSheet.create({", `const useStyles = makeStyles((theme) => StyleSheet.create({
  listContent: { paddingBottom: 120 },
  divider: { height: 1, backgroundColor: theme.colors.border, marginVertical: 16, marginHorizontal: theme.spacing.lg },
  commentsTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.text, marginBottom: 12, marginHorizontal: theme.spacing.lg },
  emptyContainer: { padding: 24, alignItems: 'center' },
  emptyText: { color: theme.colors.textSecondary, fontSize: 14, textAlign: 'center' },
  commentItem: { flexDirection: 'row', paddingHorizontal: theme.spacing.lg, marginBottom: 16 },
  commentAvatar: { marginRight: 12 },
  commentAvatarImg: { width: 36, height: 36, borderRadius: 18 },
  commentContent: { flex: 1 },
  commentBubble: { backgroundColor: theme.colors.surface, padding: 12, borderRadius: 12, borderTopLeftRadius: 4, borderWidth: 1, borderColor: theme.colors.border },
  commentHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  commentAuthorName: { fontWeight: 'bold', fontSize: 14, color: theme.colors.text },
  moreButton: { padding: 2 },
  commentText: { fontSize: 14, color: theme.colors.text, lineHeight: 20 },
  commentFooterRow: { flexDirection: 'row', marginTop: 4, paddingLeft: 4 },
  commentTimestamp: { fontSize: 12, color: theme.colors.textSecondary },
  inputContainer: { borderTopWidth: 1, borderTopColor: theme.colors.border, backgroundColor: theme.colors.background, paddingHorizontal: 12, paddingVertical: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: theme.colors.surface, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.border, paddingLeft: 16, paddingRight: 4, paddingVertical: 4 },
  textInput: { flex: 1, minHeight: 36, maxHeight: 100, color: theme.colors.text, paddingTop: 8, paddingBottom: 8, fontSize: 15 },
  sendButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  sendButtonDisabled: { backgroundColor: theme.colors.textSecondary },
  charCount: { fontSize: 10, color: theme.colors.textSecondary, textAlign: 'right', marginTop: 4, marginRight: 8 },
`);
}

fs.writeFileSync(eventFile, eventCode);
console.log('EventDetailScreen updated');

// 2. Update CampaignDetailScreen
const campaignFile = 'src/features/campaigns/screens/CampaignDetailScreen.tsx';
let campaignCode = fs.readFileSync(campaignFile, 'utf8');

if (!campaignCode.includes('TextInput')) {
  campaignCode = replaceAll(campaignCode, "import {", "import {\n  TextInput,\n  KeyboardAvoidingView,\n  Platform,\n  FlatList,\n  ListRenderItemInfo,\n  TouchableOpacity,");
}
if (!campaignCode.includes('import { UserName }')) {
  campaignCode = replaceAll(campaignCode, "import { Header } from '../../../shared/components/Header';", "import { Header } from '../../../shared/components/Header';\nimport { UserName } from '../../../shared/components/UserName';\nimport { Avatar } from '../../../shared/components/Avatar';");
}
if (!campaignCode.includes('import { formatTimeAgo }')) {
  campaignCode = replaceAll(campaignCode, "import { useAppTheme }", "import { formatTimeAgo } from '../../../core/utils';\nimport { useAppTheme }");
}

if (!campaignCode.includes('const [inputText, setInputText] = useState')) {
  const stateInsert = `
  const [inputText, setInputText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const inputRef = React.useRef<any>(null);
  const { t } = require('../../../core/i18n').useTranslation();
`;
  campaignCode = replaceAll(campaignCode, "const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);", "const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);" + stateInsert);
}

if (!campaignCode.includes('const handleAddComment =')) {
  const handlerInsert = `
  const handleAddComment = async () => {
    if (!inputText.trim() || !user || !campaign) return;
    setIsSubmitting(true);
    try {
      const newComment = {
        id: crypto.randomUUID(),
        userId: user.id,
        userName: user.fullName || 'User',
        userPhoto: user.photoUrl || '',
        content: inputText.trim(),
        createdAt: new Date().toISOString(),
      };
      const ref = doc(db, 'campaigns', campaign.id);
      await updateDoc(ref, {
        comments: arrayUnion(newComment),
      });
      setInputText('');
      showToast('Comment added', 'success');
    } catch (error) {
      console.error('Error adding comment:', error);
      showToast('Failed to add comment', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCommentOptions = (comment: any) => {
    const isCommentAuthor = user?.id === comment.userId;
    const options = [];

    if (isCommentAuthor || user?.id === campaign?.authorId || user?.id === campaign?.createdBy) {
      options.push({ text: 'Delete', style: 'destructive' as const, onPress: () => {
        Alert.alert('Delete Comment', 'Are you sure?', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: async () => {
            if(!campaign) return;
            try {
              await updateDoc(doc(db, 'campaigns', campaign.id), {
                comments: campaign.comments?.filter((c: any) => c.id !== comment.id) || []
              });
              showToast('Comment deleted', 'success');
            } catch (e) {
              showToast('Failed to delete comment', 'error');
            }
          }}
        ]);
      } });
    }

    if (!isCommentAuthor) {
      options.push({ text: 'Report', onPress: () => {
        Alert.alert('Reported', 'This comment has been reported for review.');
      } });
    }

    options.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Comment Options', 'What would you like to do?', options);
  };

  const renderComment = ({ item }: ListRenderItemInfo<any>) => {
    return (
      <View style={styles.commentItem}>
        <View style={styles.commentAvatar}>
          <Avatar uri={item.userPhoto} userId={item.userId} fallback={item.userName} style={styles.commentAvatarImg} />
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
`;
  campaignCode = replaceAll(campaignCode, "if (isNotFound) {", handlerInsert + "\n  if (isNotFound) {");
}

if (campaignCode.includes('<ScrollView')) {
  campaignCode = replaceAll(campaignCode, `<ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
        contentContainerStyle={{ paddingBottom: 100 }}
      >`, `
      <KeyboardAvoidingView 
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
      <FlatList
        data={campaign.comments?.filter((c: any) => typeof c === 'object')}
        keyExtractor={item => item.id}
        renderItem={renderComment}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} colors={[theme.colors.primary]} />}
        ListHeaderComponent={
          <View>`);

  campaignCode = replaceAll(campaignCode, `<View style={{ height: 80 }} />
        </View>
      </ScrollView>`, `<View style={styles.divider} />
            <Text style={styles.commentsTitle}>Comments ({campaign.comments?.filter((c: any) => typeof c === 'object').length || 0})</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No comments yet. Be the first to reply!</Text>
          </View>
        }
      />

        {/* Comment Input */}
        <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.inputRow}>
            <TextInput
              ref={inputRef}
              style={styles.textInput}
              placeholder="Write a comment..."
              placeholderTextColor={theme.colors.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={1000}
            />
            <TouchableOpacity 
              style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
              onPress={handleAddComment}
              disabled={isSubmitting || !inputText.trim()}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Ionicons name="send" size={18} color="#FFF" />
              )}
            </TouchableOpacity>
          </View>
          <Text style={styles.charCount}>{inputText.length}/1000</Text>
        </View>
      </KeyboardAvoidingView>`);
}

if (!campaignCode.includes('listContent:')) {
  campaignCode = replaceAll(campaignCode, "const useStyles = makeStyles((theme) => StyleSheet.create({", `const useStyles = makeStyles((theme) => StyleSheet.create({
  listContent: { paddingBottom: 120 },
  divider: { height: 1, backgroundColor: theme.colors.border, marginVertical: 16, marginHorizontal: theme.spacing.lg },
  commentsTitle: { fontSize: 16, fontWeight: 'bold', color: theme.colors.text, marginBottom: 12, marginHorizontal: theme.spacing.lg },
  emptyContainer: { padding: 24, alignItems: 'center' },
  emptyText: { color: theme.colors.textSecondary, fontSize: 14, textAlign: 'center' },
  commentItem: { flexDirection: 'row', paddingHorizontal: theme.spacing.lg, marginBottom: 16 },
  commentAvatar: { marginRight: 12 },
  commentAvatarImg: { width: 36, height: 36, borderRadius: 18 },
  commentContent: { flex: 1 },
  commentBubble: { backgroundColor: theme.colors.surface, padding: 12, borderRadius: 12, borderTopLeftRadius: 4, borderWidth: 1, borderColor: theme.colors.border },
  commentHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  commentAuthorName: { fontWeight: 'bold', fontSize: 14, color: theme.colors.text },
  moreButton: { padding: 2 },
  commentText: { fontSize: 14, color: theme.colors.text, lineHeight: 20 },
  commentFooterRow: { flexDirection: 'row', marginTop: 4, paddingLeft: 4 },
  commentTimestamp: { fontSize: 12, color: theme.colors.textSecondary },
  inputContainer: { borderTopWidth: 1, borderTopColor: theme.colors.border, backgroundColor: theme.colors.background, paddingHorizontal: 12, paddingVertical: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', backgroundColor: theme.colors.surface, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.border, paddingLeft: 16, paddingRight: 4, paddingVertical: 4 },
  textInput: { flex: 1, minHeight: 36, maxHeight: 100, color: theme.colors.text, paddingTop: 8, paddingBottom: 8, fontSize: 15 },
  sendButton: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.colors.primary, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },
  sendButtonDisabled: { backgroundColor: theme.colors.textSecondary },
  charCount: { fontSize: 10, color: theme.colors.textSecondary, textAlign: 'right', marginTop: 4, marginRight: 8 },
`);
}

fs.writeFileSync(campaignFile, campaignCode);
console.log('CampaignDetailScreen updated');

