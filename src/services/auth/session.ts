import { onAuthStateChanged, signOut as firebaseSignOut, type User } from 'firebase/auth';

import { auth } from '../../config/firebase';
import { signOutOfGoogle } from './google';

export type { User };

export const subscribeToAuth = (callback: (user: User | null) => void) =>
    onAuthStateChanged(auth, callback);

export const signOut = async (): Promise<void> => {
    await signOutOfGoogle();
    await firebaseSignOut(auth);
};
