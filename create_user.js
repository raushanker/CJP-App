const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc } = require('firebase/firestore');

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

async function run() {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, "test1@example.com", "password123");
    const user = userCredential.user;
    console.log("Created user:", user.uid);
    await setDoc(doc(db, 'users', user.uid), {
      id: user.uid,
      email: user.email,
      fullName: 'Test Agent',
      profilePhoto: '',
      createdAt: new Date().toISOString()
    });
    console.log("User doc created.");
  } catch (err) {
    console.error(err);
  }
}
run();
