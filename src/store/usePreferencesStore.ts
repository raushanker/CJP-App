import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';

interface PreferencesState {
  showChatBubble: boolean;
  setShowChatBubble: (show: boolean) => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      showChatBubble: true,
      setShowChatBubble: (show) => set({ showChatBubble: show }),
    }),
    {
      name: 'cjp-preferences-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
