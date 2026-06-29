import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Platform } from 'react-native';

export const logAdminAction = async (
  adminId: string,
  action: string,
  details: any,
  status: 'SUCCESS' | 'FAILURE',
  errorMessage?: string
) => {
  try {
    if (!adminId) return;
    await addDoc(collection(db, 'adminLogs'), {
      adminId,
      action,
      details,
      status,
      errorMessage: errorMessage || null,
      device: Platform.OS,
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.error('Failed to write admin log:', error);
  }
};
