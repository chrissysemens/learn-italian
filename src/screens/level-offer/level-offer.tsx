import { StyleSheet, Text, View } from 'react-native';

import type { CefrLevel } from '../../../types';
import { Cue, InstrumentShell, Prompt } from '../../components/instrument';
import type { LevelOffer } from '../../domain';
import { READY_MASTERY } from '../../services/learning/level-progress';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    name: string;
    offer: LevelOffer;
    from: CefrLevel;
    to: CefrLevel;
    busy: boolean;
    error: string | null;
    onAccept: () => void;
    onDecline: () => void;
}

/** Congratulations and a move up, or a friendly offer to go back. Always a choice (docs/progression.md). */
export const LevelOfferScreen = ({ name, offer, from, to, busy, error, onAccept, onDecline }: Props) => {
    const up = offer === 'up';

    return (
        <InstrumentShell
            keys={[
                {
                    label: up ? 'NOT YET' : 'NO THANKS',
                    glyph: '←',
                    hint: `Stay at ${from}`,
                    onPress: onDecline,
                    disabled: busy,
                },
                {
                    label: up ? `ANDIAMO · ${to}` : `BACK TO ${to}`,
                    glyph: '→',
                    hint: `Move to ${to}`,
                    onPress: onAccept,
                    hot: true,
                    busy,
                    span: 2,
                },
            ]}
        >
            <View style={styles.levels} accessible accessibilityLabel={`From ${from} to ${to}`}>
                <Text style={styles.from}>{from}</Text>
                <Text style={styles.arrow}>→</Text>
                <Text style={styles.to}>{to}</Text>
            </View>

            {up && <Prompt style={styles.congratulations}>{`Complimenti, ${name}!`}</Prompt>}
            <Text style={styles.paragraph}>
                {up
                    ? `Every ${from} skill has stayed at ${READY_MASTERY} or above for five practice days. You did that slowly and properly.`
                    : `${from} is a big step, and finding it hard is part of learning. Some time back at ${to} might make it easier.`}
            </Text>

            <Prompt size="medium">{up ? `Vuoi passare ad ${to}?` : `Vuoi ripassare ${to}?`}</Prompt>
            <Cue>{up ? `→ would you like to move up to ${to}?` : `→ would you like to go over ${to} again?`}</Cue>

            <Text style={styles.note}>
                Your bars for both levels are kept, and you can switch from the menu at any time.
            </Text>
            {error && <Text style={styles.error}>{error}</Text>}
        </InstrumentShell>
    );
};

const styles = StyleSheet.create({
    levels: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 14,
        marginBottom: 26,
    },
    from: {
        color: colours.faint,
        fontFamily: typography.medium,
        fontSize: 48,
        letterSpacing: -2,
    },
    arrow: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 26,
    },
    to: {
        color: colours.signal,
        fontFamily: typography.medium,
        fontSize: 64,
        letterSpacing: -2.5,
    },
    congratulations: {
        marginBottom: 14,
    },
    paragraph: {
        color: colours.secondary,
        fontFamily: typography.regular,
        fontSize: 18,
        lineHeight: 27,
        marginBottom: 30,
    },
    note: {
        color: colours.muted,
        fontFamily: typography.regular,
        fontSize: 14,
        lineHeight: 21,
        marginTop: 30,
    },
    error: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 20,
        marginTop: 16,
    },
});
