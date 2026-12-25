import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';

import { mistakeReportSchema } from '@percoso/shared';

import { adminDb } from './admin';
import { AI_MODEL } from './ai-model';
import { requireUid } from './auth';
import { counterRef, todayKey } from './usage/daily-limit';

/** Plenty for a real learner; stops the collection being filled with junk. */
export const DAILY_REPORT_LIMIT = 30;

/**
 * Saves a learner's "Something wrong?" report for a person to check.
 * The note is untrusted text: never put it straight into a prompt.
 */
export const reportMistake = onCall(async request => {
    const uid = requireUid(request);

    const parsed = mistakeReportSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new HttpsError('invalid-argument', 'Invalid report.');
    }

    const day = todayKey();
    const counter = counterRef(uid, day);
    const report = adminDb().collection('mistakeReports').doc();

    try {
        await adminDb().runTransaction(async transaction => {
            const sent = ((await transaction.get(counter)).get('reports') as number | undefined) ?? 0;
            if (sent >= DAILY_REPORT_LIMIT) {
                throw new HttpsError('resource-exhausted', 'That\'s all the reports for today. Thank you!');
            }
            transaction.set(counter, { uid, day, reports: sent + 1 }, { merge: true });
            transaction.set(report, {
                ...parsed.data,
                learnerId: uid,
                /** The model in use when it was reported. */
                model: AI_MODEL,
                status: 'new',
                createdAt: FieldValue.serverTimestamp(),
            });
        });
    } catch (error) {
        if (error instanceof HttpsError) throw error;
        console.error('REPORT NOT SAVED', { uid, error });
        throw new HttpsError('internal', 'The report could not be saved.');
    }

    return { saved: true };
});
