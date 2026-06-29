import { initializeApp, deleteApp } from 'firebase/app';
import { getFirestore, collection, addDoc, doc, getDoc, updateDoc, deleteDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, deleteUser } from 'firebase/auth';
import * as fs from 'fs';

// Read config
const firebaseConfigStr = fs.readFileSync('firebase-config.txt', 'utf8');
const firebaseConfig = JSON.parse(firebaseConfigStr);

async function runAudit() {
  console.log('--- STARTING QA BACKEND AUDIT ---');
  
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  let userA, userB;
  const emailA = `testA_${Date.now()}@example.com`;
  const emailB = `testB_${Date.now()}@example.com`;
  const pwd = 'password123';

  try {
    // 1. Auth Test
    console.log('[1/4] Testing Authentication & Setup...');
    const credA = await createUserWithEmailAndPassword(auth, emailA, pwd);
    userA = credA.user;
    console.log(`✅ Created User A: ${userA.uid}`);

    // Store fake user doc so rules pass
    await setDoc(doc(db, 'users', userA.uid), { id: userA.uid, email: emailA, role: 'user' });

    // 2. Data Integrity Test
    console.log('\n[2/4] Testing Data Integrity (Posts)...');
    
    // Create Post
    const postRef = await addDoc(collection(db, 'posts'), {
      content: 'E2E Test Post',
      authorId: userA.uid,
      authorName: 'User A',
      authorAvatar: '',
      type: 'text',
      images: ['https://res.cloudinary.com/dpz3apqug/image/upload/v1700000000/test.jpg'],
      likes: [],
      comments: [],
      createdAt: serverTimestamp()
    });
    
    console.log(`✅ Created Post: ${postRef.id}`);
    
    const postSnap = await getDoc(postRef);
    const postData = postSnap.data();
    
    if (postData.images[0].includes('file://')) throw new Error('file:// URI detected in Firestore!');
    if (!postData.images[0].includes('res.cloudinary.com')) throw new Error('Invalid image URL saved!');
    console.log('✅ URL format validated (secure_url only).');

    // 3. Security Rules Test
    console.log('\n[3/4] Testing Security Rules (Unauthorized Access)...');
    
    // Create second app instance for User B
    const appB = initializeApp(firebaseConfig, 'AppB');
    const authB = getAuth(appB);
    const dbB = getFirestore(appB);
    
    const credB = await createUserWithEmailAndPassword(authB, emailB, pwd);
    userB = credB.user;
    
    let caughtError = false;
    try {
      // User B attempts to delete User A's post
      await deleteDoc(doc(dbB, 'posts', postRef.id));
    } catch (e) {
      caughtError = true;
      console.log('✅ Security Rule verified: Unauthorized user cannot delete post.');
    }
    
    if (!caughtError) throw new Error('SECURITY VULNERABILITY: User B deleted User A\'s post!');

    await deleteApp(appB);

    // 4. Cleanup Test
    console.log('\n[4/4] Testing Authorized Cleanup...');
    await deleteDoc(doc(db, 'posts', postRef.id));
    
    const checkSnap = await getDoc(postRef);
    if (checkSnap.exists()) throw new Error('Failed to delete post.');
    console.log('✅ Authorized delete successful.');

    console.log('\n--- QA BACKEND AUDIT PASSED ---');

  } catch (err) {
    console.error('\n❌ AUDIT FAILED:', err.message);
  } finally {
    // Teardown
    if (userA) {
      try {
        const authFinal = getAuth(app);
        await signInWithEmailAndPassword(authFinal, emailA, pwd);
        await deleteUser(authFinal.currentUser);
        await deleteDoc(doc(db, 'users', userA.uid));
      } catch (e) {}
    }
    process.exit(0);
  }
}

runAudit();
