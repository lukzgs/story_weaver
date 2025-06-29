import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// To prevent crashes when Firebase credentials are not set, initialization is commented out.
// To enable Firebase, please fill in your credentials in the .env file and uncomment the lines below.

// const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
// const firestore = app ? getFirestore(app) : null;
// const auth = app ? getAuth(app) : null;

// Mock exports to prevent breaking imports across the app.
export const app = null;
export const firestore = null;
export const auth = null;
