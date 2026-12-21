import { StyleSheet, Text, View } from 'react-native';

import type { ExerciseType } from '../../../types';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

/** Exercise types as instrument "channels", in curriculum order. */
export const CHANNELS: { type: ExerciseType; label: string }[] = [
    { type: 'translate_en_it', label: 'TRAD EN→IT' },
    { type: 'translate_it_en', label: 'TRAD IT→EN' },
    { type: 'respond', label: 'RISPONDI' },
    { type: 'describe', label: 'DESCRIVI' },
    { type: 'complete', label: 'COMPLETA' },
    { type: 'conversation', label: 'DIALOGO' },
    { type: 'review', label: 'RIPASSO' },
];

interface Props {
    active: ExerciseType;
}

/**
 * Shows the active channel with its neighbours either side, like a channel
 * selector on hardware. Purely informational; the curriculum picks the channel.
 */
export const ChannelStrip = ({ active }: Props) => {
    const index = Math.max(0, CHANNELS.findIndex(channel => channel.type === active));
    const start = Math.min(Math.max(0, index - 1), CHANNELS.length - 3);
    const visible = CHANNELS.slice(start, start + 3);

    return (
        <View style={styles.container} accessibilityLabel={`Exercise: ${CHANNELS[index]?.label}`}>
            {visible.map(channel => {
                const on = channel.type === active;
                const number = CHANNELS.indexOf(channel) + 1;

                return (
                    <Text
                        key={channel.type}
                        style={[styles.channel, on && styles.on]}
                        numberOfLines={1}
                    >
                        CH{number} {channel.label}
                    </Text>
                );
            })}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 8,
        borderTopWidth: 1,
        borderTopColor: colours.line,
        paddingTop: 10,
    },
    channel: {
        flexShrink: 1,
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 10,
        letterSpacing: 1,
    },
    on: {
        color: colours.signal,
    },
});
