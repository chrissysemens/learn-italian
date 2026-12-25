import { HttpsError, type CallableRequest } from 'firebase-functions/v2/https';

/**
 * Who may open the dashboard: DASHBOARD_EMAILS in functions/.env, separated by
 * commas. It's not in the code because the repository is public. While it's
 * unset, nobody gets in.
 */
const allowedEmails = (): string[] =>
    (process.env.DASHBOARD_EMAILS ?? '')
        .split(',')
        .map(email => email.trim().toLowerCase())
        .filter(email => email.length > 0);

/** Throws unless the caller is signed in with a verified, allowed address. */
export const requireOwner = (request: CallableRequest): void => {
    const token = request.auth?.token;
    if (!token) {
        throw new HttpsError('unauthenticated', 'Sign in to continue.');
    }

    const allowed = allowedEmails();
    if (allowed.length === 0) {
        console.warn('DASHBOARD_EMAILS IS NOT SET');
    }
    // Without the verified check, anyone could claim the address.
    if (token.email_verified !== true || !token.email || !allowed.includes(token.email.toLowerCase())) {
        throw new HttpsError('permission-denied', 'This account can\'t open the dashboard.');
    }
};
