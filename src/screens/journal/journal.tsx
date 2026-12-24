import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Cue, InstrumentShell, Prompt } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { LessonBody } from '../../components/lesson-body';
import type { Lesson } from '../../domain';
import { lessonService } from '../../services/lesson/lesson-service-instance';
import { reportError } from '../../services/monitoring/sentry';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    learnerId: string;
    onClose: () => void;
}

const formatDate = (iso: string) => {
    const date = new Date(iso);
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
};

/** Every Teach Me lesson the learner has read. Opens on the latest one. */
export const JournalScreen = ({ learnerId, onClose }: Props) => {
    const [lesson, setLesson] = useState<Lesson | null>(null);
    /** The latest lesson's number, which is also how many there are. */
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    /** The lesson that failed to load ('latest' on opening), for RETRY. */
    const [failed, setFailed] = useState<number | 'latest' | null>(null);
    const mounted = useRef(true);

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    const load = useCallback(async (target: number | 'latest') => {
        setLoading(true);
        setFailed(null);
        try {
            const found = target === 'latest'
                ? await lessonService.getLatest(learnerId)
                : await lessonService.getBySequence(learnerId, target);
            if (!mounted.current) return;
            if (!found && target !== 'latest') throw new Error(`Lesson ${target} not found.`);
            setLesson(found);
            if (target === 'latest') setTotal(found?.sequence ?? 0);
        } catch (err) {
            console.error('Loading journal failed', err);
            reportError(err, { stage: 'journal' });
            if (mounted.current) setFailed(target);
        } finally {
            if (mounted.current) setLoading(false);
        }
    }, [learnerId]);

    useEffect(() => {
        void load('latest');
    }, [load]);

    const keys: KeyProps[] = [
        { label: 'BACK', glyph: '↩', hint: 'Back to the exercise', onPress: onClose },
    ];
    if (failed !== null) {
        keys.push({ label: 'RETRY', glyph: '↺', hint: 'Try again', onPress: () => void load(failed), hot: true });
    } else if (lesson && total > 1) {
        keys.push(
            {
                label: 'OLDER',
                glyph: '←',
                hint: 'Previous lesson',
                onPress: () => void load(lesson.sequence - 1),
                disabled: loading || lesson.sequence <= 1,
            },
            {
                label: 'NEWER',
                glyph: '→',
                hint: 'Next lesson',
                onPress: () => void load(lesson.sequence + 1),
                disabled: loading || lesson.sequence >= total,
            },
        );
    }

    return (
        <InstrumentShell
            // A new lesson starts at the top of the page.
            key={lesson?.id ?? 'empty'}
            status={lesson ? `LESSON ${lesson.sequence} / ${total}` : 'JOURNAL'}
            keys={keys}
        >
            {failed !== null && (
                <Text style={styles.error}>Couldn't load that lesson. Check your connection and try again.</Text>
            )}

            {loading && !lesson && <ActivityIndicator color={colours.signal} style={styles.loading} />}

            {!loading && !lesson && failed === null && (
                <>
                    <Prompt>Il tuo diario</Prompt>
                    <Cue>→ your learning journal</Cue>
                    <Text style={styles.empty}>
                        Nothing here yet. When you're stuck on an exercise, tap the teacher's hat. Every lesson you read is kept here.
                    </Text>
                </>
            )}

            {lesson && (
                <>
                    <Text style={styles.date}>{formatDate(lesson.createdAt)}</Text>
                    <LessonBody lesson={lesson.content} />
                </>
            )}
        </InstrumentShell>
    );
};

const styles = StyleSheet.create({
    loading: {
        marginTop: 80,
    },
    error: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 20,
        marginBottom: 20,
    },
    empty: {
        color: colours.secondary,
        fontFamily: typography.regular,
        fontSize: 17,
        lineHeight: 26,
        marginTop: 26,
    },
    date: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 12,
        marginBottom: 12,
    },
});
