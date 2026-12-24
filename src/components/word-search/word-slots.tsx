import { StyleSheet, Text, View } from 'react-native';

import type { PlacedWord } from '@percoso/shared';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    words: PlacedWord[];
    /** Italian words already found. */
    found: string[];
    /** Words whose first letter has been given away. */
    hinted: string[];
}

/** One line per hidden word: a dot per letter until it's found, then its meaning. */
export const WordSlots = ({ words, found, hinted }: Props) => (
    <View style={styles.list}>
        {words.map(word => {
            const length = word.cells.length;
            if (found.includes(word.italian)) {
                return (
                    <Text key={word.italian} style={styles.found}>
                        {word.italian}
                        <Text style={styles.meaning}>{`  ${word.meanings[0]}`}</Text>
                    </Text>
                );
            }

            const first = hinted.includes(word.italian) ? word.italian[0].toUpperCase() : null;
            return (
                <Text
                    key={word.italian}
                    style={styles.hidden}
                    accessibilityLabel={`Hidden word, ${length} letters${first ? `, starts with ${first}` : ''}`}
                >
                    {first && <Text style={styles.first}>{first} </Text>}
                    {Array(first ? length - 1 : length).fill('·').join(' ')}
                </Text>
            );
        })}
    </View>
);

const styles = StyleSheet.create({
    list: {
        marginTop: 20,
        gap: 4,
    },
    hidden: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 15,
        lineHeight: 23,
    },
    first: {
        color: colours.text,
    },
    found: {
        color: colours.correct,
        fontFamily: typography.mono,
        fontSize: 15,
        lineHeight: 23,
    },
    meaning: {
        color: colours.secondary,
    },
});
