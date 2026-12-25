/**
 * Firebase Integration — Safe Lazy Initialization for Auth & Session Management
 * Never crashes when VITE_FIREBASE_* env vars are absent; clearly reports unconfigured state.
 */

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  type User,
  type Auth,
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export function isFirebaseConfigured(): boolean {
  return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
}

let cachedAuth: Auth | null = null;

function getFirebaseAuth(): Auth {
  if (!isFirebaseConfigured()) {
    throw new Error('Firebase credentials are not configured in .env.local. Running in local DPDP session mode.');
  }
  if (cachedAuth) return cachedAuth;

  const app: FirebaseApp = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  cachedAuth = getAuth(app);
  return cachedAuth;
}

export async function signUp(email: string, password: string): Promise<User> {
  const authInstance = getFirebaseAuth();
  const cred = await createUserWithEmailAndPassword(authInstance, email, password);
  return cred.user;
}

export async function signIn(email: string, password: string): Promise<User> {
  const authInstance = getFirebaseAuth();
  const cred = await signInWithEmailAndPassword(authInstance, email, password);
  return cred.user;
}

export async function logOut(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const authInstance = getFirebaseAuth();
  await signOut(authInstance);
}

export function onAuthChange(callback: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured()) {
    callback(null);
    return () => {};
  }
  try {
    const authInstance = getFirebaseAuth();
    return onAuthStateChanged(authInstance, callback);
  } catch {
    callback(null);
    return () => {};
  }
}

export function getCurrentUser(): User | null {
  if (!isFirebaseConfigured()) return null;
  try {
    return getFirebaseAuth().currentUser;
  } catch {
    return null;
  }
}
