/**
 * CJP App — Auth Store (Zustand)
 *
 * Manages the current user session, authentication state, and profile updates.
 */

import { create } from 'zustand';
import type { User, SavedItemPreview } from '../shared/types';

import { auth, db } from '../core/firebase';
import { doc, getDoc, setDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Platform } from 'react-native';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
}

interface AuthActions {
  setUser: (user: User | null) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  setAuthenticated: (isAuthenticated: boolean) => void;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  updateExpoPushToken: (token: string) => Promise<void>;
  toggleSavedItem: (item: SavedItemPreview) => Promise<void>;
  initAuthListener: () => void;
}

type AuthStore = AuthState & AuthActions;

const initialState: AuthState = {
  user: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,
};

export const useAuthStore = create<AuthStore>((set, get) => ({
  ...initialState,

  setUser: (user) =>
    set({
      user,
    }),
    
  setAuthenticated: (isAuthenticated) =>
    set({
      isAuthenticated,
    }),

  setLoading: (isLoading) => set({ isLoading }),

  setError: (error) => set({ error, isLoading: false }),

  logout: async () => {
    try {
      if (Platform.OS !== 'web') {
        try {
          await GoogleSignin.signOut();
        } catch (e) {
          // Ignore
        }
      }
      await signOut(auth);
      set({ ...initialState, isLoading: false });
    } catch (e) {
      console.error(e);
    }
  },

  updateProfile: async (updates) => {
    const { user } = get();
    if (!user) return;
    
    // Optimistic update
    set({ user: { ...user, ...updates } });
    
    try {
      // Helper to recursively remove undefined values
      const cleanUndefined = (obj: any): any => {
        if (Array.isArray(obj)) {
          return obj.map(cleanUndefined);
        } else if (obj !== null && typeof obj === 'object') {
          return Object.fromEntries(
            Object.entries(obj)
              .filter(([_, v]) => v !== undefined)
              .map(([k, v]) => [k, cleanUndefined(v)])
          );
        }
        return obj;
      };

      const cleanUpdates = cleanUndefined(updates);

      // Persist to firestore
      await setDoc(doc(db, 'users', user.id), cleanUpdates, { merge: true });
    } catch (error: any) {
      console.error("Error updating profile in Firestore:", error);
      // Revert if needed, but for simplicity we keep optimistic update
    }
  },

  updateExpoPushToken: async (token: string) => {
    const { user, isAuthenticated } = get();
    if (!user || !isAuthenticated) return;
    
    try {
      const userRef = doc(db, 'users', user.id);
      await updateDoc(userRef, {
        expoPushTokens: arrayUnion(token),
        updatedAt: new Date().toISOString()
      });
      // Optionally update local state too
      set({ user: { ...user, expoPushToken: token } as any });
    } catch (e) {
      console.error('Error updating Expo Push token:', e);
    }
  },

  toggleSavedItem: async (item: SavedItemPreview) => {
    const { user, updateProfile } = get();
    if (!user) return;

    const savedItems = user.savedItems || [];
    const exists = savedItems.find(i => i.id === item.id);
    
    let newSavedItems;
    if (exists) {
      newSavedItems = savedItems.filter(i => i.id !== item.id);
    } else {
      newSavedItems = [item, ...savedItems];
    }

    await updateProfile({ savedItems: newSavedItems });
  },

  initAuthListener: () => {
    onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDoc.exists()) {
            set({ user: userDoc.data() as User, isAuthenticated: true, isLoading: false });
          } else {
            // User exists in Auth but not in Firestore - maybe needs to complete profile
            set({ user: { id: firebaseUser.uid, email: firebaseUser.email || '' } as User, isAuthenticated: true, isLoading: false });
          }
        } catch (e) {
           console.warn('Could not fetch user doc (might be offline). Using basic auth state.', e);
           set({ 
             user: { id: firebaseUser.uid, email: firebaseUser.email || '' } as User, 
             isAuthenticated: true, 
             isLoading: false 
           });
        }
      } else {
        set({ user: null, isAuthenticated: false, isLoading: false });
      }
    });
  }
}));

export default useAuthStore;
