import type { LessonContent } from '@percoso/shared';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { InstrumentShell } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { LessonBody } from '../../components/lesson-body';
import { SomethingWrong } from '../../components/something-wrong';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    level: string;
    /** Null while the lesson is being written, or when it failed. */
    lesson: LessonContent | null;
    /** The lesson's journal number, once it's saved. */
    sequence?: number;
    error: string | null;
    onRetry: () => void;
    onBack: () => void;
    onReport: () => void;
}

/** Teach Me: key words, the rule and examples, then back to the exercise. */
export const LessonScreen = ({ level, lesson, sequence, error, onRetry, onBack, onReport }: Props) => {
    const keys: KeyProps[] = [
        { label: 'BACK', glyph: '←', hint: 'Back to the exercise', onPress: onBack, hot: lesson !== null },
    ];
    if (error) {
        keys.push({ label: 'RETRY', glyph: '↺', hint: 'Try again', onPress: onRetry, hot: true, span: 2 });
    }

    return (
        <InstrumentShell level={level} status={sequence ? `LESSON ${sequence}` : 'LESSON'} keys={keys}>
            {error && <Text style={styles.error}>{error}</Text>}

            {!lesson && !error && (
                <View style={styles.loading}>
                    <ActivityIndicator color={colours.signal} />
                    <Text style={styles.loadingText}>Preparing your lesson...</Text>
                </View>
            )}

            {lesson && (
                <>
                    <LessonBody lesson={lesson} />
                    <SomethingWrong onPress={onReport} aiNotice />
                </>
            )}
        </InstrumentShell>
    );
};

const styles = StyleSheet.create({
    loading: {
        alignItems: 'center',
        gap: 16,
        marginTop: 80,
    },
    loadingText: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 13,
    },
    error: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 20,
    },
});
