import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';

/**
 * Every AI function requires a signed-in user. The uid (not anything the
 * app sends) identifies the learner for usage and limits.
 */
export const requireUid = (request: CallableRequest): string => {
    const uid = request.auth?.uid;
    if (!uid) {
        throw new HttpsError('unauthenticated', 'Sign in to continue.');
    }
    return uid;
};
