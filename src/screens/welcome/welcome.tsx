import { StyleSheet, Text, View } from 'react-native';

import { InstrumentShell, Prompt } from '../../components/instrument';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    name: string;
    /** "AVANTI" on first sign-in, "BACK" when reopened from the menu. */
    keyLabel: 'AVANTI' | 'BACK';
    onDone: () => void;
}

const PARAGRAPHS = [
    "This isn't a quiz, and there's no clock.",
    "You'll get stuck. That's where the learning happens.",
    "When you don't know something, stop and go and find it: a dictionary, a translation site, a friend. Say it out loud. Try to remember it before you move on.",
    'A few exercises done slowly beat fifty done fast.',
    'AI writes the exercises, lessons and feedback, so some will have mistakes. If something looks off, tap "Something wrong?" and we\'ll check it.',
];

/**
 * What Percoso is: guided learning, not a quiz (docs/progression.md).
 * Shown once on first sign-in, and from the menu after that.
 */
export const WelcomeScreen = ({ name, keyLabel, onDone }: Props) => (
    <InstrumentShell
        keys={[{
            label: keyLabel,
            glyph: keyLabel === 'BACK' ? '←' : '→',
            hint: keyLabel === 'BACK' ? 'Back to the menu' : 'Choose your level',
            onPress: onDone,
            hot: true,
        }]}
    >
        <Prompt>{`Ciao, ${name}.`}</Prompt>
        <View style={styles.body}>
            {PARAGRAPHS.map(paragraph => (
                <Text key={paragraph} style={styles.paragraph}>{paragraph}</Text>
            ))}
        </View>
    </InstrumentShell>
);

const styles = StyleSheet.create({
    body: {
        marginTop: 28,
        gap: 18,
    },
    paragraph: {
        color: colours.secondary,
        fontFamily: typography.regular,
        fontSize: 18,
        lineHeight: 27,
    },
});
