import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyApc-rIq8ZZ_FferS6GfLCuCKdTNkf3Gdg',
  authDomain: 'victoria-santa-mystery.firebaseapp.com',
  projectId: 'victoria-santa-mystery',
  storageBucket: 'victoria-santa-mystery.firebasestorage.app',
  messagingSenderId: '1046858285249',
  appId: '1:1046858285249:web:73ef3d3fd069e7fde09440',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
