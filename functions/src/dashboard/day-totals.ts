import { AggregateField, Timestamp, type DocumentSnapshot } from 'firebase-admin/firestore';

import { adminDb } from '../admin';
import { modelPricing } from '../usage/pricing';
import { estimateCostUsd } from '../usage/record-usage';

export interface Totals {
    requests: number;
    tokens: number;
    costUsd: number;
}

/** One UTC day of AI calls. Finished days are kept in usageTotals/{yyyy-mm-dd}. */
export interface DayTotals extends Totals {
    day: string;
    /** Calls whose model has no price, so they're missing from costUsd. */
    unpriced: number;
    byStage: Record<string, Totals>;
    byType: Record<string, Totals>;
    byLearner: Record<string, Totals>;
    /** Exercises given out, including those that need no AI. */
    exercises: number;
    reports: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
/** Wait a little after midnight before a day counts as finished. */
const SETTLE_MS = 10 * 60 * 1000;
const DAYS_AT_ONCE = 10;

export const dayKey = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The last `count` UTC days, oldest first, ending today. */
export const lastDays = (count: number, now: number): string[] =>
    Array.from({ length: count }, (_, i) => dayKey(now - (count - 1 - i) * DAY_MS));

const emptyDay = (day: string): DayTotals => ({
    day, requests: 0, tokens: 0, costUsd: 0, unpriced: 0,
    byStage: {}, byType: {}, byLearner: {}, exercises: 0, reports: 0,
});

/** Changes when a price does, so days with unpriced calls are worked out again. */
const pricesKey = () => JSON.stringify(modelPricing);

const add = (groups: Map<string, Totals>, key: string, tokens: number, costUsd: number) => {
    const group = groups.get(key) ?? { requests: 0, tokens: 0, costUsd: 0 };
    groups.set(key, {
        requests: group.requests + 1,
        tokens: group.tokens + tokens,
        costUsd: group.costUsd + costUsd,
    });
};

/** exerciseType can come from the app, so only plain names become keys. */
const groupKey = (value: unknown) =>
    typeof value === 'string' && /^[a-z][a-z0-9_-]{0,39}$/i.test(value) ? value : 'other';

const learnerKey = (value: unknown) =>
    typeof value === 'string' && /^[a-z0-9-]{1,128}$/i.test(value) ? value : 'other';

const count = (row: DocumentSnapshot, field: string) => {
    const value = row.get(field);
    return typeof value === 'number' ? value : 0;
};

/** The cost stored with the call, or worked out now for calls made before prices were set. */
const costOf = (row: DocumentSnapshot): number | null => {
    const stored = row.get('estimatedCostUsd');
    if (typeof stored === 'number') return stored;
    return estimateCostUsd(String(row.get('model')), {
        input_tokens: count(row, 'inputTokens'),
        output_tokens: count(row, 'outputTokens'),
        total_tokens: count(row, 'totalTokens'),
        input_tokens_details: {
            cached_tokens: count(row, 'cachedInputTokens'),
            cache_write_tokens: count(row, 'cacheWriteTokens'),
        },
    });
};

const addUpDay = async (day: string): Promise<DayTotals> => {
    const start = Date.parse(`${day}T00:00:00Z`);
    const during = (collection: string) => adminDb().collection(collection)
        .where('createdAt', '>=', Timestamp.fromMillis(start))
        .where('createdAt', '<', Timestamp.fromMillis(start + DAY_MS));

    const [calls, exercises, reports] = await Promise.all([
        during('aiUsage').select(
            'stage', 'model', 'learnerId', 'exerciseType', 'estimatedCostUsd', 'totalTokens',
            'inputTokens', 'cachedInputTokens', 'cacheWriteTokens', 'outputTokens',
        ).get(),
        adminDb().collection('usageDaily').where('day', '==', day)
            .aggregate({ total: AggregateField.sum('exercises') }).get(),
        during('mistakeReports').count().get(),
    ]);

    const totals = emptyDay(day);
    totals.exercises = exercises.data().total ?? 0;
    totals.reports = reports.data().count;

    const byStage = new Map<string, Totals>();
    const byType = new Map<string, Totals>();
    const byLearner = new Map<string, Totals>();
    for (const row of calls.docs) {
        const cost = costOf(row);
        const tokens = count(row, 'totalTokens');
        totals.requests += 1;
        totals.tokens += tokens;
        totals.costUsd += cost ?? 0;
        if (cost === null) totals.unpriced += 1;
        add(byStage, groupKey(row.get('stage')), tokens, cost ?? 0);
        add(byType, groupKey(row.get('exerciseType')), tokens, cost ?? 0);
        add(byLearner, learnerKey(row.get('learnerId')), tokens, cost ?? 0);
    }
    return {
        ...totals,
        byStage: Object.fromEntries(byStage),
        byType: Object.fromEntries(byType),
        byLearner: Object.fromEntries(byLearner),
    };
};

/**
 * Totals for each day. A finished day is added up once, then stored, so
 * opening the dashboard normally reads only today's calls.
 */
export const totalsFor = async (days: string[], now: number): Promise<DayTotals[]> => {
    const collection = adminDb().collection('usageTotals');
    const [stored, first] = await Promise.all([
        adminDb().getAll(...days.map(day => collection.doc(day))),
        adminDb().collection('aiUsage').orderBy('createdAt').limit(1).get(),
    ]);
    const firstCall = first.docs[0]?.get('createdAt') as Timestamp | undefined;
    const firstDay = firstCall ? dayKey(firstCall.toMillis()) : null;
    const prices = pricesKey();

    const totalsOf = async (day: string, i: number): Promise<DayTotals> => {
        // Nothing to add up before the first call.
        if (!firstDay || day < firstDay) return emptyDay(day);

        const saved = stored[i].data() as { totals: DayTotals; prices: string } | undefined;
        if (saved && (saved.totals.unpriced === 0 || saved.prices === prices)) return saved.totals;

        const totals = await addUpDay(day);
        if (now >= Date.parse(`${day}T00:00:00Z`) + DAY_MS + SETTLE_MS) {
            await collection.doc(day).set({ totals, prices });
        }
        return totals;
    };

    const result: DayTotals[] = [];
    for (let i = 0; i < days.length; i += DAYS_AT_ONCE) {
        result.push(...await Promise.all(
            days.slice(i, i + DAYS_AT_ONCE).map((day, j) => totalsOf(day, i + j)),
        ));
    }
    return result;
};
