import { getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

/**
 * The default Admin app, created on first use.
 *
 * Look for it by name: don't check `getApps().length === 0`. To verify a
 * signed-in caller's token, firebase-functions creates its own named app
 * first, so the list isn't empty even though there's no default app yet.
 */
const adminApp = (): App =>
    getApps().find(app => app.name === '[DEFAULT]') ?? initializeApp();

export const adminDb = () => getFirestore(adminApp());
export const adminAuth = () => getAuth(adminApp());
