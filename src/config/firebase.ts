import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getAuth, initializeAuth, type Auth } from 'firebase/auth';
// The React Native build of Auth (Metro picks it via the react-native export
// condition); firebase/auth's own types omit getReactNativePersistence.
import { getReactNativePersistence } from '@firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  connectFunctionsEmulator,
  getFunctions,
} from 'firebase/functions';

const requiredEnv = (name: string): string => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required Firebase environment variable: ${name}`);
  }

  return value;
}

const firebaseConfig = {
  apiKey: requiredEnv('EXPO_PUBLIC_FIREBASE_API_KEY'),
  authDomain: requiredEnv('EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN'),
  projectId: requiredEnv('EXPO_PUBLIC_FIREBASE_PROJECT_ID'),
  storageBucket: requiredEnv('EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: requiredEnv('EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID'),
  appId: requiredEnv('EXPO_PUBLIC_FIREBASE_APP_ID'),
};

export const firebaseApp: FirebaseApp = getApps().length > 0
  ? getApp()
  : initializeApp(firebaseConfig);

export const db: Firestore = getFirestore(firebaseApp);

/** Signed-in state survives app restarts via AsyncStorage. */
const createAuth = (): Auth => {
  try {
    return initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    // Already initialised (e.g. after a fast refresh).
    return getAuth(firebaseApp);
  }
};

export const auth: Auth = createAuth();

const app = getApp();

export const functions = getFunctions(app);

/**
 * Dev builds use the local Functions emulator only when its host is set,
 * e.g. EXPO_PUBLIC_FUNCTIONS_EMULATOR_HOST=192.168.0.106 (your machine's LAN IP).
 * Leave it unset to call the deployed functions. Email sign-in needs those,
 * because the emulator can't sign custom tokens without service account credentials.
 */
const emulatorHost = process.env.EXPO_PUBLIC_FUNCTIONS_EMULATOR_HOST;

if (process.env.NODE_ENV === 'development' && emulatorHost) {
  connectFunctionsEmulator(functions, emulatorHost, 5001);
}