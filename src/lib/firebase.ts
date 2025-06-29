import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCIpNiXnbNwXTlPE2LQiEq7lJzSDzO7tTs",
  authDomain: "depicta.firebaseapp.com",
  projectId: "depicta",
  storageBucket: "depicta.firebasestorage.app",
  messagingSenderId: "491974960753",
  appId: "1:491974960753:web:718340c60d361956a11dd0"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const firestore = getFirestore(app);
const auth = getAuth(app);

export { app, firestore, auth };
