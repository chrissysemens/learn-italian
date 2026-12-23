import { signInWithCustomToken } from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';

import { auth, functions } from '../../config/firebase';

/** Emails a 6-digit sign-in code (functions/src/email-otp.ts). */
export const requestEmailCode = async (email: string): Promise<void> => {
    await httpsCallable(functions, 'requestEmailCode')({ email });
};

/** Checks the code and signs in; App switches screens via the auth listener. */
export const verifyEmailCode = async (email: string, code: string): Promise<void> => {
    const result = await httpsCallable<{ email: string; code: string }, { token: string }>(
        functions,
        'verifyEmailCode',
    )({ email, code });
    await signInWithCustomToken(auth, result.data.token);
};
