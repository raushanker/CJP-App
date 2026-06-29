/**
 * CJP App — Event Store (Zustand)
 *
 * Manages events, participation, and saved/bookmarked events.
 */

import { create } from 'zustand';
import type { Event } from '../shared/types';

interface EventState {
  events: Event[];
  isLoading: boolean;
  error: string | null;
}

interface EventActions {
  setEvents: (events: Event[]) => void;
  addEvent: (event: Event) => void;
  joinEvent: (eventId: string, userId: string) => void;
  saveEvent: (eventId: string, userId: string) => void;
}

type EventStore = EventState & EventActions;

export const useEventStore = create<EventStore>((set) => ({
  events: [],
  isLoading: false,
  error: null,

  setEvents: (events) => set({ events, isLoading: false, error: null }),

  addEvent: (event) =>
    set((state) => ({ events: [event, ...state.events] })),

  joinEvent: (eventId, userId) =>
    set((state) => ({
      events: state.events.map((e) => {
        if (e.id !== eventId) return e;
        if (e.participants?.includes(userId)) return e;
        return { ...e, participants: [...(e.participants || []), userId] };
      }),
    })),

  saveEvent: (eventId, userId) =>
    set((state) => ({
      events: state.events.map((e) => {
        if (e.id !== eventId) return e;
        const alreadySaved = e.savedBy?.includes(userId) ?? false;
        return {
          ...e,
          savedBy: alreadySaved
            ? (e.savedBy || []).filter((id) => id !== userId)
            : [...(e.savedBy || []), userId],
        };
      }),
    })),
}));

export default useEventStore;
