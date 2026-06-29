/**
 * CJP App — Firebase Configuration
 *
 * Initialises Firebase App, Auth, and Firestore.
 * Uses getApps() to guard against duplicate initialisation (hot-reload safe).
 *
 * Replace the placeholder values below with your real Firebase project config.
 */

import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { initializeAuth, getAuth, getReactNativePersistence, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import { getFunctions, Functions } from 'firebase/functions';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyA0ngDVX_EQxhM2aee6pk4gG8nKSYdMIAY",
  authDomain: "cjpindia-f61b1.firebaseapp.com",
  projectId: "cjpindia-f61b1",
  storageBucket: "cjpindia-f61b1.firebasestorage.app",
  messagingSenderId: "227844119415",
  appId: "1:227844119415:web:f74ad5fd6ec20311e69f72",
  measurementId: "G-H4RYX1RTZJ"
};

let app: FirebaseApp;
let auth: Auth;

if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
} else {
  app = getApp();
  auth = getAuth(app);
}
const db: Firestore = getFirestore(app);
const functions: Functions = getFunctions(app);

export { app, auth, db, functions };
export default app;
