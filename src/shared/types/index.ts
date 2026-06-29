/**
 * CJP App — Shared Domain Types
 * All TypeScript interfaces used across the application.
 */

import type { NavigatorScreenParams } from '@react-navigation/native';

// ─── User ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  fullName: string;
  profilePhoto: string;
  mobileNumber: string;
  state: string;
  district: string;
  profession: string;
  dateOfBirth: string;
  lazyStatus: string;
  rantTopic: string;
  memberId: string;
  memberSince: string;
  isAdmin: boolean;
  isVerified?: boolean;
  pronoun?: string;
  headline?: string;
  createdAt: string;
  updatedAt: string;
  savedItems?: SavedItemPreview[];
}

export interface SavedItemPreview {
  id: string;
  type: 'post' | 'campaign' | 'event';
  title: string;
  imageUrl?: string;
  savedAt: string;
  authorName?: string;
}

// ─── Posts & Social ──────────────────────────────────────────────────────────

export type PostType = 'text' | 'image' | 'video' | 'poll';

export interface Poll {
  question: string;
  options: PollOption[];
  expiresAt: string;
}

export interface PollOption {
  text: string;
  votes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  userPhoto: string;
  content: string;
  createdAt: string;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  content: string;
  images: string[];
  videoLink?: string;
  poll?: Poll | null;
  likes: string[];
  likesCount?: number;
  comments: Comment[];
  createdAt: string;
  type: PostType;
}

// ─── Campaigns ───────────────────────────────────────────────────────────────

export interface Campaign {
  id: string;
  authorId: string;
  authorName: string;
  createdBy: string;
  title: string;
  shortDescription?: string;
  description: string;
  coverImage?: string;
  banner?: string;
  images?: string[];
  category: string;
  startDate?: string;
  endDate?: string;
  location?: string;
  contactNumber?: string;
  externalLink?: string;
  objectives?: string[];
  status: 'active' | 'completed' | 'cancelled';
  participantsCount: number;
  likes: string[];
  comments: Comment[];
  shares: number;
  reportCount: number;
  cloudinaryPublicIds: string[];
  participants: string[];
  targetCount: number;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

// ─── Petitions ───────────────────────────────────────────────────────────────

export interface PetitionSignature {
  name: string;
  mobile: string;
  state: string;
  district: string;
  userId: string;
  createdAt: string;
}

export interface Petition {
  id: string;
  title: string;
  description: string;
  signatures: PetitionSignature[];
  targetCount: number;
  createdAt: string;
  isActive: boolean;
}

// ─── Events ──────────────────────────────────────────────────────────────────

export interface Event {
  id: string;
  authorId: string;
  authorName: string;
  createdBy: string;
  title: string;
  description: string;
  coverImage?: string;
  banner?: string;
  images?: string[];
  date: string;
  time: string;
  endTime?: string;
  venue: string;
  city?: string;
  location?: string;
  gallery?: string[];
  category: string;
  eventType?: string;
  registrationRequired: boolean;
  maxAttendees?: number;
  attendeesCount: number;
  participants?: string[];
  likes: string[];
  googleMapsLink?: string;
  maxParticipants?: number;
  organizerName?: string;
  contactNumber?: string;
  website?: string;
  status: 'active' | 'completed' | 'cancelled';
  comments: Comment[];
  shares: number;
  reportCount: number;
  cloudinaryPublicIds: string[];
  savedBy: string[];
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

// ─── Volunteering ────────────────────────────────────────────────────────────

export type TaskStatus = 'pending' | 'in_progress' | 'completed';

export interface VolunteerTask {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  assignedAt: string;
  completedAt: string | null;
}

export interface Volunteer {
  userId: string;
  categories: string[];
  tasks: VolunteerTask[];
  activityScore: number;
  contributionScore: number;
  achievements: string[];
}

// ─── Notifications ───────────────────────────────────────────────────────────

export type NotificationType =
  | 'like'
  | 'comment'
  | 'campaign'
  | 'petition'
  | 'event'
  | 'volunteer'
  | 'announcement'
  | 'general';

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  data: Record<string, string>;
  read: boolean;
  createdAt: string;
}

// ─── Navigation ──────────────────────────────────────────────────────────────

export type AuthStackParamList = {
  Splash: undefined;
  Login: undefined;
  CompleteProfile: { isFirstTime?: boolean };
};

export type MainTabParamList = {
  Home: undefined;
  Campaigns: undefined;
  Create: undefined;
  Events: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  // Auth flow
  Auth: NavigatorScreenParams<AuthStackParamList>;

  // Main Tabs
  Main: NavigatorScreenParams<MainTabParamList>;

  // Posts
  CreatePost: undefined;
  PostDetail: { postId: string };

  // Campaigns
  CampaignDetail: { campaignId: string };
  CreateCampaign: { editCampaignId?: string } | undefined;

  // Events
  EventDetail: { eventId: string };
  CreateEvent: { editEventId?: string } | undefined;

  // Petitions
  Petitions: undefined;
  PetitionDetail: { petitionId: string };
  CreatePetition: undefined;

  // Volunteering
  Volunteer: undefined;
  VolunteerTaskDetail: { taskId: string };

  // Profile
  EditProfile: undefined;
  MemberCard: undefined;
  Settings: undefined;

  // Notifications
  Notifications: undefined;

  // External Links
  WebViewBrowser: { url: string; title: string };
};

// Augment React Navigation for global type safety
declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
