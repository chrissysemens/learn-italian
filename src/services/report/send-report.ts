import { FirebaseError } from 'firebase/app';
import { httpsCallable } from 'firebase/functions';
import type { MistakeReport, ReportReason, ReportSource } from '@percoso/shared';

import { functions } from '../../config/firebase';
import type { Exercise } from '../../domain';

export interface NewReport {
    source: ReportSource;
    reason: ReportReason;
    note: string;
    exercise: Exercise;
    /** What was on screen: the answer, its evaluation, the lesson or the word. */
    context: Record<string, unknown>;
}

export const sendReport = async ({ source, reason, note, exercise, context }: NewReport): Promise<void> => {
    const report: MistakeReport = {
        source,
        reason,
        note,
        exercise: {
            id: exercise.id,
            type: exercise.type,
            level: exercise.level,
            difficulty: exercise.difficulty,
            competencyIds: exercise.competencyIds,
        },
        details: JSON.stringify({ content: exercise.content, review: exercise.review, ...context }),
    };
    await httpsCallable(functions, 'reportMistake', { timeout: 20_000 })(report);
};

export const reportErrorMessage = (error: unknown): string =>
    error instanceof FirebaseError && error.code === 'functions/resource-exhausted'
        ? "That's all the reports for today. Thank you!"
        : "Couldn't send it. Check your connection and try again.";
