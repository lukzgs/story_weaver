import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCIpNiXnbNwXTlPE2LQiEq7lJzSDzO7tTs",
  authDomain: "depicta.firebaseapp.com",
  projectId: "depicta",
  storageBucket: "depicta.appspot.com",
  messagingSenderId: "491974960753",
  appId: "1:491974960753:web:718340c60d361956a11dd0"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Using initializeFirestore to enable long-polling as a potential workaround
// for stubborn connectivity issues, and ignoring undefined properties as a good practice.
const firestore = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  ignoreUndefinedProperties: true,
});

const auth = getAuth(app);

export { app, firestore, auth };
