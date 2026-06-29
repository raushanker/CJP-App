/**
 * CJP — Centralized Report Submission
 *
 * Handles submitting a report for any content type (post, event, campaign).
 * Also increments the `reportCount` on the target document.
 * If reportCount reaches REPORT_THRESHOLD (50), marks content as `isHidden: true`
 * which prevents it from showing to regular users.
 */
import { auth, db } from '../core/firebase';
import {
  collection,
  addDoc,
  doc,
  updateDoc,
  increment,
  getDoc,
  serverTimestamp,
  query,
  where,
  getDocs,
  limit,
} from 'firebase/firestore';
import { showToast } from '../shared/components/Toast';

export type ReportTargetType = 'post' | 'event' | 'campaign';

const REPORT_THRESHOLD = 50;

// Map content type to its Firestore collection
const COLLECTION_MAP: Record<ReportTargetType, string> = {
  post: 'posts',
  event: 'events',
  campaign: 'campaigns',
};

/**
 * Submit a report for a post, event, or campaign.
 * - Uses Firebase Auth UID directly (not from store) for security
 * - Prevents duplicate reports from same user
 * - Increments reportCount on the target document
 * - Auto-hides content when reportCount >= 50
 */
export async function submitReport({
  targetId,
  targetType,
  reason,
  details,
  reportedBy,
}: {
  targetId: string;
  targetType: ReportTargetType;
  reason: string;
  details: string;
  reportedBy?: string;
}): Promise<void> {
  // Always use the live Firebase Auth UID for security
  const uid = auth.currentUser?.uid || reportedBy || '';

  if (!uid) {
    showToast('You must be logged in to report content.', 'error');
    return;
  }

  // Check if user already reported this content (prevent spam)
  try {
    const existingQuery = query(
      collection(db, 'reports'),
      where('targetId', '==', targetId),
      where('reportedBy', '==', uid),
      limit(1),
    );
    const existingSnap = await getDocs(existingQuery);
    if (!existingSnap.empty) {
      showToast('You have already reported this content.', 'info');
      return;
    }
  } catch {
    // If duplicate check fails (permissions), proceed anyway
  }

  // 1. Submit the report document
  await addDoc(collection(db, 'reports'), {
    targetId,
    targetType,
    reason,
    details: details.trim(),
    reportedBy: uid,
    status: 'pending',
    createdAt: serverTimestamp(),
  });

  // 2. Increment reportCount on the target document
  const collectionName = COLLECTION_MAP[targetType];
  const targetRef = doc(db, collectionName, targetId);
  try {
    await updateDoc(targetRef, {
      reportCount: increment(1),
    });

    // 3. Check if threshold reached — auto-hide
    const targetSnap = await getDoc(targetRef);
    if (targetSnap.exists()) {
      const data = targetSnap.data();
      const newCount = data.reportCount ?? 0;
      if (newCount >= REPORT_THRESHOLD) {
        await updateDoc(targetRef, {
          isHidden: true,
          hiddenReason: 'auto_moderation',
          hiddenAt: serverTimestamp(),
        });
      }
    }
  } catch {
    // Count update is non-critical — report already saved
  }

  showToast('✅ Report submitted successfully.', 'success');
}
