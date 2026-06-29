import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../core/firebase';

export interface CachedUser {
  id: string;
  fullName: string;
  username: string;
  profilePhoto: string;
  isVerified: boolean;
  isAdmin?: boolean;
  updatedAt: number;
}

interface UserCacheState {
  users: Record<string, CachedUser>;
  fetchUser: (userId: string) => Promise<void>;
  updateUser: (userId: string, partialData: Partial<CachedUser>) => void;
}

// Memory-only deduplication map to prevent multiple simultaneous getDoc calls
const pendingRequests = new Map<string, Promise<void>>();


export const useUserCacheStore = create<UserCacheState>()(
  persist(
    (set, get) => ({
      users: {},

      fetchUser: async (userId: string) => {
        if (!userId) return;

        // If currently fetching, wait for that promise
        if (pendingRequests.has(userId)) {
          return pendingRequests.get(userId);
        }

        const fetchPromise = (async () => {
          try {
            const docRef = doc(db, 'users', userId);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
              const data = docSnap.data();
              const cachedUser: CachedUser = {
                id: userId,
                fullName: data.fullName || 'User',
                username: data.username || '',
                profilePhoto: data.profilePhoto || '',
                isVerified: !!data.isVerified,
                isAdmin: !!data.isAdmin,
                updatedAt: Date.now(),
              };

              set((state) => ({
                users: {
                  ...state.users,
                  [userId]: cachedUser,
                },
              }));
            }
          } catch (error) {
            console.error(`[UserCache] Failed to fetch user ${userId}`, error);
          } finally {
            pendingRequests.delete(userId);
          }
        })();

        pendingRequests.set(userId, fetchPromise);
        return fetchPromise;
      },

      updateUser: (userId: string, partialData: Partial<CachedUser>) => {
        if (!userId) return;
        set((state) => {
          const existing = state.users[userId] || {
            id: userId,
            fullName: 'User',
            username: '',
            profilePhoto: '',
            isVerified: false,
            updatedAt: Date.now(),
          };
          return {
            users: {
              ...state.users,
              [userId]: {
                ...existing,
                ...partialData,
                updatedAt: Date.now(),
              },
            },
          };
        });
      },
    }),
    {
      name: 'cjp-user-cache', // unique name
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
