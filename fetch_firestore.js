const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs, query, limit, orderBy } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function fetchDocs() {
  const campaignsSnap = await getDocs(query(collection(db, 'campaigns'), orderBy('createdAt', 'desc'), limit(2)));
  console.log("=== LATEST CAMPAIGNS ===");
  campaignsSnap.forEach(doc => {
    const data = doc.data();
    if(data.createdAt) data.createdAt = data.createdAt.toDate();
    console.log(JSON.stringify(data, null, 2));
  });

  const eventsSnap = await getDocs(query(collection(db, 'events'), orderBy('createdAt', 'desc'), limit(2)));
  console.log("=== LATEST EVENTS ===");
  eventsSnap.forEach(doc => {
    const data = doc.data();
    if(data.createdAt) data.createdAt = data.createdAt.toDate();
    console.log(JSON.stringify(data, null, 2));
  });
  
  process.exit(0);
}

fetchDocs().catch(console.error);
