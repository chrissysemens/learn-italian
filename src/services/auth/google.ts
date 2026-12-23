import {
    GoogleSignin,
    isErrorWithCode,
    isSuccessResponse,
    statusCodes,
} from '@react-native-google-signin/google-signin';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';

import { auth } from '../../config/firebase';

/** Web OAuth client ID (Google Cloud → Credentials; Firebase usually creates one). */
const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

let configured = false;

const configure = () => {
    if (configured) return;
    if (!webClientId) {
        throw new Error('EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID is not configured.');
    }
    GoogleSignin.configure({ webClientId });
    configured = true;
};

export class SignInCancelled extends Error {}

/** Native Google account picker → Firebase credential. */
export const signInWithGoogle = async (): Promise<void> => {
    configure();

    try {
        await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
        const response = await GoogleSignin.signIn();

        if (!isSuccessResponse(response)) {
            throw new SignInCancelled();
        }

        const idToken = response.data.idToken;
        if (!idToken) {
            throw new Error('Google did not return an ID token (check the web client ID).');
        }

        await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    } catch (error) {
        if (isErrorWithCode(error) && error.code === statusCodes.IN_PROGRESS) {
            throw new SignInCancelled();
        }
        throw error;
    }
};

export const signOutOfGoogle = async (): Promise<void> => {
    if (!configured) return;
    try {
        await GoogleSignin.signOut();
    } catch {
        // Not signed in with Google; nothing to do.
    }
};
