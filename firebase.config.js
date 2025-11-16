import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
// ⚠️ Add your Firebase config here
const firebaseConfig = {
  apiKey: "AIzaSyBY16hzetJ-1TTRMgThRyGs5uS_2IuzlvU",
  authDomain: "myfinanceapp-3fe96.firebaseapp.com",
  projectId: "myfinanceapp-3fe96",
  storageBucket: "myfinanceapp-3fe96.firebasestorage.app",
  messagingSenderId: "546633196771",
  appId: "1:546633196771:web:357bb09b345439d0f8d1d6"
};


// Initialize Firebase App
let app;
try {
  app = initializeApp(firebaseConfig);
  console.log("Firebase initialized successfully");
} catch (error) {
  console.error("Firebase initialization error:", error);
}

// Initialize Auth with persistence
let auth;
try {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage)
  });
  console.log("Auth initialized successfully");
} catch (error) {
  // If auth is already initialized, use getAuth
  auth = getAuth(app);
  console.log("Auth already initialized");
}

// Initialize Firestore
const db = getFirestore(app);

export { auth, db };
export default app;