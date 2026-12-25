import { z } from 'zod';

export const REPORT_NOTE_MAX_CHARS = 500;

/** "Something wrong?": a learner telling us the AI, or a word list, made a mistake. */
export const mistakeReportSchema = z.object({
    /** The screen it was sent from. */
    source: z.enum(['review', 'lesson', 'word_search']),
    reason: z.enum(['italian_wrong', 'answer_right', 'explanation_wrong', 'other']),
    note: z.string().trim().max(REPORT_NOTE_MAX_CHARS),
    exercise: z.object({
        id: z.string().max(200),
        type: z.string().max(40),
        level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
        difficulty: z.string().max(40),
        competencyIds: z.array(z.string().max(100)).max(10),
    }),
    /** Everything on screen as JSON, so the mistake can be looked into later. */
    details: z.string().max(30_000),
});

export type MistakeReport = z.infer<typeof mistakeReportSchema>;
export type ReportSource = MistakeReport['source'];
export type ReportReason = MistakeReport['reason'];
