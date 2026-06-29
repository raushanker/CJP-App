/**
 * Set isAdmin: true on Firestore user document by email.
 * Run: node scripts/setAdmin.mjs
 * Uses firebase-admin via service account OR firebase-tools REST API.
 */

import { initializeApp } from 'firebase/app';
import { getFirestore, query, collection, where, getDocs, updateDoc, doc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyA0ngDVX_EQxhM2aee6pk4gG8nKSYdMIAY",
  authDomain: "cjpindia-f61b1.firebaseapp.com",
  projectId: "cjpindia-f61b1",
  storageBucket: "cjpindia-f61b1.firebasestorage.app",
  messagingSenderId: "227844119415",
  appId: "1:227844119415:web:f74ad5fd6ec20311e69f72",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const TARGET_EMAIL = 'rkisonline72@gmail.com';

async function main() {
  console.log(`🔍 Looking up user with email: ${TARGET_EMAIL}`);
  const q = query(collection(db, 'users'), where('email', '==', TARGET_EMAIL));
  const snap = await getDocs(q);

  if (snap.empty) {
    // Try secondary field names
    const q2 = query(collection(db, 'users'), where('emailAddress', '==', TARGET_EMAIL));
    const snap2 = await getDocs(q2);
    if (snap2.empty) {
      console.error('❌ User not found! Make sure the user has logged in to the app at least once.');
      process.exit(1);
    }
    const userDoc = snap2.docs[0];
    await updateDoc(doc(db, 'users', userDoc.id), { isAdmin: true });
    console.log(`✅ Admin set! UID: ${userDoc.id}`);
    return;
  }

  const userDoc = snap.docs[0];
  await updateDoc(doc(db, 'users', userDoc.id), { isAdmin: true });
  console.log(`✅ Admin set! UID: ${userDoc.id}, Email: ${TARGET_EMAIL}`);
  process.exit(0);
}

main().catch(e => { console.error('Error:', e.message); process.exit(1); });
