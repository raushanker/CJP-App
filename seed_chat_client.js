const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, addDoc, serverTimestamp } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: "AIzaSyA0ngDVX_EQxhM2aee6pk4gG8nKSYdMIAY",
  authDomain: "cjpindia-f61b1.firebaseapp.com",
  projectId: "cjpindia-f61b1",
  storageBucket: "cjpindia-f61b1.firebasestorage.app",
  messagingSenderId: "227844119415",
  appId: "1:227844119415:web:f74ad5fd6ec20311e69f72",
  measurementId: "G-H4RYX1RTZJ"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function seed() {
  try {
    // You should have some user account already created, let's try a common one or create a dummy one
    // But since the rule is allow create: if true temporarily, maybe we don't even need auth.
    // Wait, the rule is allow create: if request.auth != null; so we DO need auth.
    await signInWithEmailAndPassword(auth, "test@test.com", "password123");
  } catch (e) {
    console.log("Auth failed, please run this after creating test@test.com");
    return;
  }

  const msgs = [
    {
      text: "Hello everyone! Excited to join the community.",
      userId: "mockUser1",
      userName: "Rahul Kumar",
      userAvatar: "",
      createdAt: serverTimestamp(),
      type: "text"
    },
    {
      text: "Has anyone seen the latest campaign update?",
      userId: "mockUser2",
      userName: "Priya Singh",
      userAvatar: "",
      createdAt: serverTimestamp(),
      type: "text"
    },
    {
      text: "Yes, I just registered for the weekend event!",
      userId: "mockUser3",
      userName: "Amit Verma",
      userAvatar: "",
      createdAt: serverTimestamp(),
      type: "text"
    }
  ];

  for (const m of msgs) {
    await addDoc(collection(db, 'chat_room'), m);
  }
  console.log("Mock messages seeded!");
  process.exit(0);
}

seed();
