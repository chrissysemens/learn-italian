import type { Timestamp } from 'firebase-admin/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { z } from 'zod';

import { adminDb } from '../admin';
import { lastDays, totalsFor, type DayTotals, type Totals } from './day-totals';
import { requireOwner } from './owner';

const requestSchema = z.object({
    days: z.union([z.literal(7), z.literal(30), z.literal(90)]),
});

const TOP_LEARNERS = 5;
const RECENT_REPORTS = 20;

const learnersOver = (days: DayTotals[]) => {
    const learners = new Map<string, Totals>();
    for (const day of days) {
        for (const [uid, used] of Object.entries(day.byLearner)) {
            const total = learners.get(uid) ?? { requests: 0, tokens: 0, costUsd: 0 };
            learners.set(uid, {
                requests: total.requests + used.requests,
                tokens: total.tokens + used.tokens,
                costUsd: total.costUsd + used.costUsd,
            });
        }
    }
    return {
        active: learners.size,
        // The start of the uid is enough to find them in the Firebase console.
        top: [...learners]
            .sort(([, a], [, b]) => b.costUsd - a.costUsd || b.requests - a.requests)
            .slice(0, TOP_LEARNERS)
            .map(([uid, used]) => ({ learner: uid.slice(0, 8), ...used })),
    };
};

const recentReports = async () => {
    const reports = await adminDb().collection('mistakeReports')
        .orderBy('createdAt', 'desc').limit(RECENT_REPORTS).get();
    return reports.docs.map(report => ({
        id: report.id,
        createdAt: (report.get('createdAt') as Timestamp).toMillis(),
        source: report.get('source'),
        reason: report.get('reason'),
        note: report.get('note'),
        type: report.get('exercise.type'),
        level: report.get('exercise.level'),
        model: report.get('model'),
        details: report.get('details'),
    }));
};

/** Everything the private dashboard page (dashboard/) shows. Owner only. */
export const spendingDashboard = onCall({ timeoutSeconds: 120 }, async request => {
    requireOwner(request);

    const parsed = requestSchema.safeParse(request.data);
    if (!parsed.success) {
        throw new HttpsError('invalid-argument', 'Choose 7, 30 or 90 days.');
    }

    const now = Date.now();
    try {
        const [totals, reports] = await Promise.all([
            totalsFor(lastDays(parsed.data.days, now), now),
            recentReports(),
        ]);
        return {
            days: totals.map(({ byLearner, ...day }) => ({
                ...day,
                activeLearners: Object.keys(byLearner).length,
            })),
            learners: learnersOver(totals),
            reports,
        };
    } catch (error) {
        console.error('DASHBOARD FAILED', { error });
        throw new HttpsError('internal', 'The dashboard could not be loaded.');
    }
});
