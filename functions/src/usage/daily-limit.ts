import { getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

/**
 * Max OpenAI calls per user per UTC day, across generate, evaluate and
 * converse. A cost and abuse guard, not a product allowance (see TODO §6).
 * About 150 ≈ 50 exercises. The real bill ceiling is the OpenAI budget limit.
 */
export const DAILY_AI_CALL_LIMIT = 150;

const db = () => {
    if (getApps().length === 0) initializeApp();
    return getFirestore();
};

const todayKey = () => new Date().toISOString().slice(0, 10);

/** Server-only counter: usageDaily/{uid}_{yyyy-mm-dd}. */
const counterRef = (uid: string) =>
    db().collection('usageDaily').doc(`${uid}_${todayKey()}`);

/** Throws resource-exhausted once the user has reached today's limit. */
export const assertWithinDailyLimit = async (uid: string): Promise<void> => {
    const snapshot = await counterRef(uid).get();
    const calls = (snapshot.get('calls') as number | undefined) ?? 0;
    if (calls >= DAILY_AI_CALL_LIMIT) {
        console.warn('DAILY AI LIMIT REACHED', { uid, calls });
        throw new HttpsError(
            'resource-exhausted',
            'You have reached today\'s practice limit. Come back tomorrow!',
        );
    }
};

/** Counts one OpenAI call. Never throws. */
export const countAiCall = async (uid: string): Promise<void> => {
    try {
        await counterRef(uid).set(
            { uid, day: todayKey(), calls: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() },
            { merge: true },
        );
    } catch (error) {
        console.error('AI CALL NOT COUNTED', { uid, error });
    }
};
