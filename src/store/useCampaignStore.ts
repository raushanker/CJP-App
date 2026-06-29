/**
 * CJP App — Campaign Store (Zustand)
 *
 * Manages campaigns list and participation.
 */

import { create } from 'zustand';
import type { Campaign } from '../shared/types';

interface CampaignState {
  campaigns: Campaign[];
  isLoading: boolean;
  error: string | null;
}

interface CampaignActions {
  setCampaigns: (campaigns: Campaign[]) => void;
  addCampaign: (campaign: Campaign) => void;
  joinCampaign: (campaignId: string, userId: string) => void;
}

type CampaignStore = CampaignState & CampaignActions;

export const useCampaignStore = create<CampaignStore>((set) => ({
  campaigns: [],
  isLoading: false,
  error: null,

  setCampaigns: (campaigns) =>
    set({ campaigns, isLoading: false, error: null }),

  addCampaign: (campaign) =>
    set((state) => ({ campaigns: [campaign, ...state.campaigns] })),

  joinCampaign: (campaignId, userId) =>
    set((state) => ({
      campaigns: state.campaigns.map((c) => {
        if (c.id !== campaignId) return c;
        if (c.participants.includes(userId)) return c;
        return { ...c, participants: [...c.participants, userId] };
      }),
    })),
}));

export default useCampaignStore;
