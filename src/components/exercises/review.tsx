import { StyleSheet, Text, View } from 'react-native';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';
import { Meter, Note, Strong } from '../instrument';

export interface ReviewMark {
    learnerForm: string;
    correctedForm: string;
    explanation: string;
    /** Short heading for the explanation, e.g. a competency or error category. */
    label?: string;
    /** Position of learnerForm in the learner's text, when the evaluator provides it. */
    range?: { start: number; end: number } | null;
}

export interface ReviewMeter {
    label: string;
    /** Mastery after this attempt, 0..1. */
    mastery: number;
    /** Change from this attempt, -1..1 (e.g. +0.05). */
    delta: number;
}

/** One learner line in a multi-turn review (e.g. a conversation). */
export interface ReviewTurn {
    /** What the other speaker said just before, shown small for context. */
    context?: string;
    learnerText: string;
    marks: ReviewMark[];
    corrected?: string;
}

interface Props {
    /** What the learner wrote (single-answer exercises). */
    learnerText?: string;
    /** Several learner lines, each with its own marks (replaces learnerText). */
    turns?: ReviewTurn[];
    /** The prompt they answered, shown small for context. */
    source?: string;
    /** Evaluation score, -1..1 (as returned by evaluateExercise). */
    score: number;
    marks: ReviewMark[];
    meters?: ReviewMeter[];
    feedback?: string;
    /** The learner's text with the corrections applied. */
    corrected?: string;
}

type Piece =
    | { kind: 'text'; value: string }
    | { kind: 'mark'; mark: ReviewMark };

/**
 * Splits the learner's text around each mark. Uses the evaluator's range when
 * present, otherwise the first match of learnerForm after the previous mark.
 * Marks that cannot be placed are still listed in the explanations below.
 */
export const placeMarks = (text: string, marks: ReviewMark[]): Piece[] => {
    const placed = marks
        .map(mark => {
            if (mark.range && text.slice(mark.range.start, mark.range.end) === mark.learnerForm) {
                return { mark, start: mark.range.start, end: mark.range.end };
            }
            return null;
        });

    let cursor = 0;
    const located: { mark: ReviewMark; start: number; end: number }[] = [];

    marks.forEach((mark, index) => {
        const known = placed[index];
        if (known) {
            located.push(known);
            return;
        }
        if (!mark.learnerForm) return;
        const start = text.indexOf(mark.learnerForm, cursor);
        if (start === -1) return;
        located.push({ mark, start, end: start + mark.learnerForm.length });
        cursor = start + mark.learnerForm.length;
    });

    located.sort((a, b) => a.start - b.start);

    const pieces: Piece[] = [];
    let position = 0;
    for (const item of located) {
        if (item.start < position) continue; // overlapping marks: keep the first
        if (item.start > position) pieces.push({ kind: 'text', value: text.slice(position, item.start) });
        pieces.push({ kind: 'mark', mark: item.mark });
        position = item.end;
    }
    if (position < text.length) pieces.push({ kind: 'text', value: text.slice(position) });

    return pieces;
};

/**
 * Renders one correction. Pure insertions ("con" → "con il") keep the learner's
 * words and highlight only what was added; anything else is struck through
 * and replaced.
 */
/** Non-breaking padding so a highlight never splits across lines at its edges. */
const pad = (text: string) => `\u00A0${text.replace(/ /g, '\u00A0')}\u00A0`;

const MarkText = ({ mark }: { mark: ReviewMark }) => {
    const { learnerForm, correctedForm } = mark;

    if (learnerForm && correctedForm.startsWith(`${learnerForm} `)) {
        return (
            <Text>
                {learnerForm} <Text style={styles.added}>{pad(correctedForm.slice(learnerForm.length + 1))}</Text>
            </Text>
        );
    }

    if (learnerForm && correctedForm.endsWith(` ${learnerForm}`)) {
        return (
            <Text>
                <Text style={styles.added}>{pad(correctedForm.slice(0, -learnerForm.length - 1))}</Text> {learnerForm}
            </Text>
        );
    }

    return (
        <Text>
            {learnerForm.trim() !== '' && <Text style={styles.removed}>{learnerForm}</Text>}
            {learnerForm.trim() !== '' && ' '}
            <Text style={styles.added}>{pad(correctedForm)}</Text>
        </Text>
    );
};

const formatDelta =(delta: number) => {
    const points = Math.round(delta * 100);
    return points > 0 ? `+${points}` : `${points}`;
};

/** The learner's text with marks applied, then the corrected version when there were marks. */
const MarkedText = ({ text, marks, corrected }: { text: string; marks: ReviewMark[]; corrected?: string }) => (
    <>
        <Text style={styles.diff} accessibilityLabel={`You wrote: ${text}`}>
            {placeMarks(text, marks).map((piece, index) => piece.kind === 'text' ? (
                <Text key={index}>{piece.value}</Text>
            ) : (
                <MarkText key={index} mark={piece.mark} />
            ))}
        </Text>
        {corrected && marks.length > 0 && (
            <Text style={styles.corrected} accessibilityLabel={`Corrected: ${corrected}`}>
                → {corrected}
            </Text>
        )}
    </>
);

export const ReviewExercise = ({ learnerText, turns, source, score, marks, meters = [], feedback, corrected }: Props) => {
    const outOfTen = Math.round(((Math.max(-1, Math.min(1, score)) + 1) / 2) * 10);

    return (
        <View>
            <View style={styles.result}>
                <Text style={styles.resultLabel}>RESULT</Text>
                <Text style={styles.resultValue} accessibilityLabel={`Score ${outOfTen} out of 10`}>
                    ● {outOfTen} / 10
                </Text>
            </View>

            {source && <Text style={styles.source}>{source}</Text>}

            {turns
                ? turns.map((turn, index) => (
                    <View key={index} style={index > 0 ? styles.turn : undefined}>
                        {turn.context && <Text style={styles.source}>{turn.context}</Text>}
                        <MarkedText text={turn.learnerText} marks={turn.marks} corrected={turn.corrected} />
                    </View>
                ))
                : learnerText !== undefined && (
                    <MarkedText text={learnerText} marks={marks} corrected={corrected} />
                )}

            {marks.length === 0 && (
                <Note style={styles.gap}><Strong>Perfetto.</Strong> Nothing to correct.</Note>
            )}

            {marks.map((mark, index) => (
                <Note key={index} style={styles.gap}>
                    {mark.label && <Strong>{mark.label}. </Strong>}
                    {mark.explanation}
                </Note>
            ))}

            {feedback && <Note style={styles.gap}>{feedback}</Note>}

            {meters.length > 0 && (
                <View style={styles.meters}>
                    {meters.map(meter => (
                        <Meter
                            key={meter.label}
                            label={meter.label}
                            value={meter.mastery}
                            warn={meter.delta < 0}
                            readout={formatDelta(meter.delta)}
                        />
                    ))}
                </View>
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    result: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        borderTopWidth: 1,
        borderTopColor: colours.line,
        paddingTop: 10,
    },
    resultLabel: {
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 11,
        letterSpacing: 1.2,
    },
    resultValue: {
        color: colours.signal,
        fontFamily: typography.monoMedium,
        fontSize: 11,
        letterSpacing: 1.2,
    },
    source: {
        marginTop: 22,
        color: colours.muted,
        fontFamily: typography.regular,
        fontSize: 14,
        lineHeight: 20,
    },
    diff: {
        marginTop: 16,
        color: colours.text,
        fontFamily: typography.mono,
        fontSize: 17,
        lineHeight: 29,
    },
    corrected: {
        marginTop: 12,
        color: colours.correct,
        fontFamily: typography.mono,
        fontSize: 15,
        lineHeight: 23,
    },
    removed: {
        color: colours.muted,
        textDecorationLine: 'line-through',
        textDecorationColor: colours.signal,
    },
    added: {
        color: colours.signalInk,
        backgroundColor: colours.signal,
    },
    gap: {
        marginTop: 16,
    },
    turn: {
        marginTop: 6,
    },
    meters: {
        marginTop: 30,
        gap: 13,
    },
});
