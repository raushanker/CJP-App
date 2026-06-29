/**
 * CJP App — Notification Store (Zustand)
 *
 * Manages in-app notifications and unread count from Firestore.
 */

import { create } from 'zustand';
import type { Notification } from '../shared/types';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../core/firebase';
import { collection, query, orderBy, onSnapshot, limit } from 'firebase/firestore';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
}

interface NotificationActions {
  setNotifications: (notifications: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  initNotificationsListener: () => () => void;
}

type NotificationStore = NotificationState & NotificationActions;

function countUnread(notifications: Notification[]): number {
  return notifications.filter((n) => !n.read).length;
}

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],
  unreadCount: 0,

  setNotifications: (notifications) =>
    set({
      notifications,
      unreadCount: countUnread(notifications),
    }),

  addNotification: (notification) =>
    set((state) => {
      const updated = [notification, ...state.notifications];
      return {
        notifications: updated,
        unreadCount: countUnread(updated),
      };
    }),

  markAsRead: async (notificationId) => {
    set((state) => {
      const updated = state.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n,
      );
      
      // Persist
      AsyncStorage.getItem('readNotificationIds').then(val => {
        const ids = val ? JSON.parse(val) : [];
        if (!ids.includes(notificationId)) {
          ids.push(notificationId);
          AsyncStorage.setItem('readNotificationIds', JSON.stringify(ids));
        }
      });

      return {
        notifications: updated,
        unreadCount: countUnread(updated),
      };
    });
  },

  markAllAsRead: async () => {
    set((state) => {
      const updated = state.notifications.map((n) => ({ ...n, read: true }));
      const allIds = updated.map(n => n.id);
      AsyncStorage.setItem('readNotificationIds', JSON.stringify(allIds));
      
      return {
        notifications: updated,
        unreadCount: 0,
      };
    });
  },

  deleteNotification: async (notificationId) => {
    set((state) => {
      const updated = state.notifications.filter((n) => n.id !== notificationId);
      
      AsyncStorage.getItem('deletedNotificationIds').then(val => {
        const ids = val ? JSON.parse(val) : [];
        if (!ids.includes(notificationId)) {
          ids.push(notificationId);
          AsyncStorage.setItem('deletedNotificationIds', JSON.stringify(ids));
        }
      });

      return {
        notifications: updated,
        unreadCount: countUnread(updated),
      };
    });
  },

  clearAllNotifications: async () => {
    set((state) => {
      const allIds = state.notifications.map(n => n.id);
      
      AsyncStorage.getItem('deletedNotificationIds').then(val => {
        let deletedIds = val ? JSON.parse(val) : [];
        allIds.forEach(id => {
          if (!deletedIds.includes(id)) {
            deletedIds.push(id);
          }
        });
        AsyncStorage.setItem('deletedNotificationIds', JSON.stringify(deletedIds));
      });

      return {
        notifications: [],
        unreadCount: 0,
      };
    });
  },

  initNotificationsListener: () => {
    const q = query(
      collection(db, 'global_notifications'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      // Load persisted state
      let readIds: string[] = [];
      let deletedIds: string[] = [];
      try {
        const [r, d] = await Promise.all([
          AsyncStorage.getItem('readNotificationIds'),
          AsyncStorage.getItem('deletedNotificationIds')
        ]);
        if (r) readIds = JSON.parse(r);
        if (d) deletedIds = JSON.parse(d);
      } catch (e) {
        console.warn('Failed to load persisted notification state', e);
      }
      
      const readSet = new Set(readIds);
      const deletedSet = new Set(deletedIds);

      const notifs: Notification[] = [];
      snapshot.forEach((doc) => {
        if (!deletedSet.has(doc.id)) {
          const data = doc.data();
          notifs.push({
            id: doc.id,
            title: data.title || 'Notification',
            body: data.body || '',
            type: data.type || 'announcement',
            read: readSet.has(doc.id),
            createdAt: data.createdAt && data.createdAt.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
            data: data,
          });
        }
      });

      set({
        notifications: notifs,
        unreadCount: countUnread(notifs)
      });
    }, (error) => {
      console.log('Error listening to global notifications:', error);
    });

    return unsubscribe;
  }
}));

export default useNotificationStore;
