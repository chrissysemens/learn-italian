import { StyleSheet, Text, View } from 'react-native';

import type { ExerciseType } from '../../../types';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

/** Exercise types as instrument "channels": Italian name plus a plain-English gloss. */
export const CHANNELS: { type: ExerciseType; label: string; gloss: string }[] = [
    { type: 'translate_en_it', label: 'TRADUCI', gloss: 'translate · EN → IT' },
    { type: 'translate_it_en', label: 'TRADUCI', gloss: 'translate · IT → EN' },
    { type: 'respond', label: 'RISPONDI', gloss: 'answer the question' },
    { type: 'describe', label: 'DESCRIVI', gloss: 'describe the picture' },
    { type: 'complete', label: 'COMPLETA', gloss: 'fill the gaps' },
    { type: 'conversation', label: 'DIALOGO', gloss: 'conversation' },
    { type: 'word_search', label: 'CERCAPAROLE', gloss: 'word search' },
    { type: 'review', label: 'RIPASSO', gloss: 'back to an old mistake' },
];

interface Props {
    active: ExerciseType;
}

/**
 * Names the current exercise: the Italian instruction in signal orange, with
 * an English gloss so it is never cryptic.
 */
export const ChannelStrip = ({ active }: Props) => {
    const channel = CHANNELS.find(item => item.type === active);
    if (!channel) return null;

    return (
        <View style={styles.container} accessible accessibilityLabel={`${channel.label}: ${channel.gloss}`}>
            <Text style={styles.label}>{channel.label}</Text>
            <Text style={styles.gloss} numberOfLines={1}>{channel.gloss}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 12,
        borderTopWidth: 1,
        borderTopColor: colours.line,
        paddingTop: 10,
    },
    label: {
        color: colours.signal,
        fontFamily: typography.monoMedium,
        fontSize: 11,
        letterSpacing: 1.4,
    },
    gloss: {
        flexShrink: 1,
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 11,
        letterSpacing: 0.4,
    },
});
