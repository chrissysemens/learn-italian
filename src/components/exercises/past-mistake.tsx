import { StyleSheet, Text, View } from 'react-native';

import type { ReviewTarget } from '../../domain';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';
import { Note } from '../instrument';

interface Props {
    target: ReviewTarget;
    /** Null when a lesson was read, so the attempt doesn't count either way. */
    passed: boolean | null;
}

/** Shown above a Ripasso's review: the old mistake, and how today went. */
export const PastMistake = ({ target, passed }: Props) => (
    <View style={styles.container}>
        <Text style={styles.heading}>LAST TIME</Text>
        <Text style={styles.forms}>
            <Text style={styles.wrong}>{target.learnerForm.trim() || '(left out)'}</Text>
            {'  →  '}
            <Text style={styles.right}>{target.correctedForm}</Text>
        </Text>
        <Note style={styles.gap}>{target.explanation}</Note>

        <Text style={[styles.heading, styles.today]}>TODAY</Text>
        {passed !== null && (
            <Note style={styles.gap}>
                {passed ? 'You got it right this time. Ottimo!' : 'Still a tricky one. It will come round again another day.'}
            </Note>
        )}
    </View>
);

const styles = StyleSheet.create({
    container: {
        marginBottom: 18,
    },
    heading: {
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 11,
        letterSpacing: 1.2,
    },
    today: {
        marginTop: 26,
    },
    forms: {
        marginTop: 10,
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 16,
        lineHeight: 25,
    },
    wrong: {
        color: colours.muted,
        textDecorationLine: 'line-through',
        textDecorationColor: colours.signal,
    },
    right: {
        color: colours.correct,
    },
    gap: {
        marginTop: 8,
    },
});
