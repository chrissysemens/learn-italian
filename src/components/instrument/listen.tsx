import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { speaker } from '../../services/speech/speaker';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    /** Italian text to read aloud. */
    text: string;
}

/** Small transport controls under an Italian prompt: play, and play slowly. */
export const Listen = ({ text }: Props) => {
    const [playing, setPlaying] = useState<'normal' | 'slow' | null>(null);

    // Stop speaking when the prompt changes or leaves the screen.
    useEffect(() => () => void speaker.stop(), [text]);

    const play = (mode: 'normal' | 'slow') => {
        setPlaying(mode);
        void speaker.speak(text, { slow: mode === 'slow', onDone: () => setPlaying(null) });
    };

    return (
        <View style={styles.row}>
            <Pressable
                onPress={() => play('normal')}
                accessibilityRole="button"
                accessibilityLabel="Listen"
                hitSlop={8}
            >
                <Text style={[styles.key, playing === 'normal' && styles.active]}>▶ ASCOLTA</Text>
            </Pressable>
            <Pressable
                onPress={() => play('slow')}
                accessibilityRole="button"
                accessibilityLabel="Listen slowly"
                hitSlop={8}
            >
                <Text style={[styles.key, playing === 'slow' && styles.active]}>▶ LENTO</Text>
            </Pressable>
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        gap: 20,
        marginTop: 14,
    },
    key: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 12,
        letterSpacing: 1.2,
    },
    active: {
        color: colours.signal,
    },
});
