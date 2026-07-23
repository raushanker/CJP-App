import React, { useState, memo } from 'react';
import { View, Text, StyleSheet, Pressable, Share, Image, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { makeStyles, useAppTheme } from '../../core/theme';
import { ProgressBar } from './ProgressBar';
import { Campaign } from '../types';

/** Lazy-loading banner image with spinner placeholder */
const LazyBannerImage: React.FC<{ uri: string; fallbackUri: string }> = ({ uri, fallbackUri }) => {
  const theme = useAppTheme();
  const [loaded, setLoaded] = useState(false);
  const isValid = uri && uri.startsWith('https://');
  return (
    <View style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colors.primary + '15' }}>
      {!loaded && <ActivityIndicator size="small" color={theme.colors.primary} style={{ position: 'absolute', zIndex: 1 }} />}
      <Image
        source={{ uri: isValid ? uri : fallbackUri }}
        style={{ width: '100%', height: '100%', resizeMode: 'cover', opacity: loaded ? 1 : 0 }}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </View>
  );
};
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/useAuthStore';
import { useTranslation } from '../../core/i18n';
import { ReportModal } from './ReportModal';
import { ActionMenu, ActionMenuItem } from './ActionMenu';
import { db } from '../../core/firebase';
import { doc, deleteDoc, collection, serverTimestamp } from 'firebase/firestore';
import { submitReport } from '../../core/reportService';
import { showToast } from './Toast';
import { getOptimizedCloudinaryUrl } from '../../core/imageOptimizer';
import { Platform } from 'react-native';
import { ShareToChatModal } from './ShareToChatModal';

export interface CampaignCardProps {
  campaign: Campaign;
  horizontal?: boolean;
  onDelete?: (id: string) => void;
}

export const CampaignCard = memo(({ campaign, horizontal = false, onDelete }: CampaignCardProps) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const navigation = useNavigation<any>();
  const user = useAuthStore((state: any) => state.user);
  const isAuthenticated = useAuthStore((state: any) => state.isAuthenticated);
  const currentUserId = user?.id;
  const { t } = useTranslation();
  const [reportVisible, setReportVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [chatShareVisible, setChatShareVisible] = useState(false);

  const numParticipants = campaign.participantsCount ?? campaign.participants?.length ?? 0;
  const progress = campaign.targetCount > 0 ? numParticipants / campaign.targetCount : 0;

  const handlePress = () => {
    navigation.navigate('CampaignDetail', { campaignId: campaign.id });
  };

  const handleShare = async () => {
    const url = `https://play.google.com/store/apps/details?id=cockroachjantaparty.app`;
    await Share.share({
      message: `${campaign.title}\n\nSupport this campaign on the CJP App:\n${url}`,
      url: url,
    });
  };

  const handleOptionsPress = () => {
    setMenuVisible(true);
  };

  const handleDeleteCampaign = () => {
    if (Platform.OS === 'web') {
      const confirmed = window.confirm(t('Are you sure you want to delete this campaign?'));
      if (confirmed) {
        deleteDoc(doc(db, 'campaigns', campaign.id))
          .then(() => {
            showToast('Campaign successfully deleted', 'success');
            onDelete?.(campaign.id);
          })
          .catch(() => showToast('Could not delete campaign', 'error'));
      }
    } else {
      Alert.alert(t('Delete Campaign'), t('Are you sure you want to delete this campaign?'), [
        { text: t('Cancel'), style: 'cancel' },
        { 
          text: t('Delete'), 
          style: 'destructive', 
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'campaigns', campaign.id));
              showToast('Campaign successfully deleted', 'success');
              onDelete?.(campaign.id);
            } catch (e) {
              showToast('Could not delete campaign', 'error');
            }
          }
        }
      ]);
    }
  };

  const isSaved = user?.savedItems?.some((i: any) => i.id === campaign.id);

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      showToast('Please login 1st', 'error');
      return;
    }
    const { toggleSavedItem } = useAuthStore.getState();
    await toggleSavedItem({
      id: campaign.id,
      type: 'campaign',
      title: campaign.title,
      imageUrl: campaign.coverImage || campaign.images?.[0] || '',
      savedAt: new Date().toISOString(),
      authorName: campaign.authorName || 'Unknown',
    });
    showToast(isSaved ? t('Removed from Saved') : t('Saved'), 'success');
  };

  const getMenuOptions = (): ActionMenuItem[] => {
    const options: ActionMenuItem[] = [];
    const isAdmin = user?.isAdmin;
    
    if (currentUserId === campaign.authorId) {
      options.push({ label: t('Edit'), onPress: () => navigation.navigate('CreateCampaign', { editCampaignId: campaign.id }) });
      options.push({ label: t('Delete'), isDestructive: true, onPress: handleDeleteCampaign });
    } else {
      options.push({ label: isSaved ? t('Unsave') : t('Save'), onPress: handleToggleSave });
      options.push({ label: t('Report'), isDestructive: true, onPress: () => setReportVisible(true) });
      if (isAdmin) {
        options.push({ label: t('Delete (Admin)'), isDestructive: true, onPress: handleDeleteCampaign });
      }
    }
    return options;
  };

  return (
    <Pressable
      style={({ pressed }) => [
        styles.card,
        horizontal && styles.horizontalCard,
        pressed && styles.cardPressed,
      ]}
      onPress={handlePress}
      collapsable={false}
    >
      <View style={styles.banner}>
        <LazyBannerImage
          uri={getOptimizedCloudinaryUrl(campaign.coverImage || campaign.images?.[0] || '', 600) || ''}
          fallbackUri="https://res.cloudinary.com/dpz3apqug/image/upload/v1782453132/cjp_defaults/default_campaign_banner.jpg"
        />
      </View>
      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>{campaign.title}</Text>
        <Text style={styles.description} numberOfLines={2}>{campaign.shortDescription || campaign.description}</Text>
        
        <View style={styles.footer}>
          <View style={styles.participants}>
            <Ionicons name="people-outline" size={14} color={theme.colors.textSecondary} />
            <Text style={styles.participantsText}>
              {numParticipants.toLocaleString()} joined
            </Text>
          </View>
          <View style={{flexDirection: 'row', gap: 16, alignItems: 'center'}}>
            <Pressable onPress={() => navigation.navigate('CampaignDetail', { campaignId: campaign.id })} style={styles.shareBtn}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                <Ionicons name="chatbubble-outline" size={16} color={theme.colors.textSecondary} />
                <Text style={{fontSize: 12, color: theme.colors.textSecondary}}>
                  {campaign.comments?.length || 0}
                </Text>
              </View>
            </Pressable>
            <Pressable onPress={() => setChatShareVisible(true)} style={styles.shareBtn}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
                <Ionicons name="chatbubbles-outline" size={16} color={theme.colors.textSecondary} />
                <Text style={{fontSize: 12, color: theme.colors.textSecondary}}>Chat</Text>
              </View>
            </Pressable>
            <Pressable onPress={handleShare} style={styles.shareBtn}>
              <Ionicons name="share-social-outline" size={16} color={theme.colors.textSecondary} />
            </Pressable>
            {isAuthenticated && (
              <Pressable onPress={handleOptionsPress} style={styles.shareBtn}>
                <Ionicons name="ellipsis-horizontal" size={16} color={theme.colors.textSecondary} />
              </Pressable>
            )}
          </View>
        </View>

        <ProgressBar progress={progress} height={4} style={{ marginTop: theme.spacing.md }} />
      </View>
      <ActionMenu 
        visible={menuVisible} 
        onClose={() => setMenuVisible(false)} 
        options={getMenuOptions()} 
        title={t('Options')}
      />
      <ReportModal
        visible={reportVisible}
        onClose={() => setReportVisible(false)}
        onSubmit={async (reason, details) => {
          try {
            await submitReport({
              targetId: campaign.id,
              targetType: 'campaign',
              reason,
              details,
            });
          } catch (error) {
            console.error('Error submitting report:', error);
            showToast('Failed to submit report. Please try again.', 'error');
          }
        }}
      />
      
      <ShareToChatModal
        visible={chatShareVisible}
        onClose={() => setChatShareVisible(false)}
        cardId={campaign.id}
        cardType="campaign"
        title={campaign.title}
        imageUrl={campaign.coverImage || campaign.images?.[0] ? getOptimizedCloudinaryUrl(campaign.coverImage || campaign.images?.[0] || '', 400) : undefined}
        authorName={campaign.authorName || 'Campaign'}
      />
    </Pressable>
  );
});

const useStyles = makeStyles((theme) => StyleSheet.create({
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
  },
  horizontalCard: {
    width: 260,
    marginRight: theme.spacing.md,
    marginBottom: 0,
  },
  cardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  banner: {
    height: 120,
    backgroundColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: theme.spacing.md,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.colors.text,
    marginBottom: theme.spacing.xs,
    lineHeight: 22,
  },
  description: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.md,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  participants: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  participantsText: {
    fontSize: 13,
    color: theme.colors.textSecondary,
  },
  shareBtn: {
    padding: 4,
  },
}));

export default CampaignCard;
