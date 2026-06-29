import { useEffect } from 'react';
import { doc, onSnapshot, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../../store/useAuthStore';
import { useNavigation } from '@react-navigation/native';
import { AppState } from 'react-native';
import { logAdminAction } from '../utils/adminLogger';

export const useAdminSecurity = () => {
  const { user, setUser } = useAuthStore();
  const navigation = useNavigation<any>();

  const revokeAdmin = () => {
    setUser({ ...user, isAdmin: false } as any);
    try {
      navigation.navigate('Home');
    } catch (e) {
      console.warn('Navigation failed', e);
    }
  };

  // Real-time admin verification
  useEffect(() => {
    if (!user?.id) return;
    if (!user?.isAdmin) return; // Only monitor users who are currently admins

    // Real-time changes on the user's document
    const unsub = onSnapshot(doc(db, 'users', user.id), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.isAdmin !== true) {
          revokeAdmin();
        }
      }
    });

    // Explicit server-side validation function (bypasses cache)
    const validateAdminServerSide = async () => {
      try {
        const docSnap = await getDoc(doc(db, 'users', user.id));
        if (docSnap.exists() && docSnap.data().isAdmin !== true) {
          revokeAdmin();
        }
      } catch (e: any) {
        if (e.code === 'permission-denied') revokeAdmin();
      }
    };

    // Revalidate on App Resume
    const appStateSub = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        validateAdminServerSide();
      }
    });

    // Revalidate every 5 minutes
    const intervalId = setInterval(validateAdminServerSide, 5 * 60 * 1000);

    return () => {
      unsub();
      appStateSub.remove();
      clearInterval(intervalId);
    };
  }, [user?.id, user?.isAdmin]);

  const executeAdminAction = async <T,>(
    actionName: string,
    details: any,
    actionFn: () => Promise<T>
  ): Promise<T | undefined> => {
    if (!user?.isAdmin || !user?.id) {
      return;
    }

    try {
      const result = await actionFn();
      // Log success
      await logAdminAction(user.id, actionName, details, 'SUCCESS');
      return result;
    } catch (error: any) {
      // Log failure
      await logAdminAction(user.id, actionName, details, 'FAILURE', error.message);

      if (error.code === 'permission-denied' || error.message?.includes('permission-denied') || error.message?.includes('Missing or insufficient permissions')) {
        // Anti-tampering triggered
        setUser({ ...user, isAdmin: false } as any);
        try {
          navigation.navigate('Home');
        } catch (e) {
          console.warn('Navigation failed', e);
        }
      }
      throw error;
    }
  };

  return { executeAdminAction };
};
