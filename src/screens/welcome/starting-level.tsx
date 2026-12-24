import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CefrLevel } from '../../../types';
import { InstrumentShell, Note, Prompt } from '../../components/instrument';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    /** Levels that can be practised, lowest first. */
    levels: CefrLevel[];
    onDone: (level: CefrLevel) => void;
}

/** What each level feels like, because few people know what "A1" means. */
const DESCRIPTIONS: Partial<Record<CefrLevel, string>> = {
    A1: "I'm new, or I know a few words and phrases.",
    A2: 'I can talk about my day and say what I did yesterday.',
};

/** Asked once, straight after the welcome card. The menu can change it later. */
export const StartingLevelScreen = ({ levels, onDone }: Props) => {
    const [selected, setSelected] = useState(levels[0]);

    return (
        <InstrumentShell
            keys={[{
                label: 'INIZIAMO',
                glyph: '→',
                hint: `Start at ${selected}`,
                onPress: () => onDone(selected),
                hot: true,
            }]}
        >
            <Prompt>Where are you starting from?</Prompt>

            <View style={styles.levels} accessibilityRole="radiogroup">
                {levels.map(level => {
                    const checked = level === selected;
                    return (
                        <Pressable
                            key={level}
                            onPress={() => setSelected(level)}
                            accessibilityRole="radio"
                            accessibilityState={{ checked }}
                            accessibilityLabel={`${level}. ${DESCRIPTIONS[level] ?? ''}`}
                            style={({ pressed }) => [styles.level, checked && styles.checked, pressed && styles.pressed]}
                        >
                            <Text style={[styles.name, checked && styles.checkedName]}>{level}</Text>
                            <Text style={styles.description}>{DESCRIPTIONS[level]}</Text>
                        </Pressable>
                    );
                })}
            </View>

            <Note style={styles.note}>Not sure? Start with {levels[0]}. You can change it in the menu at any time.</Note>
        </InstrumentShell>
    );
};

const styles = StyleSheet.create({
    levels: {
        marginTop: 28,
        gap: 12,
    },
    level: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 18,
        paddingHorizontal: 18,
        paddingVertical: 20,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colours.panelEdge,
        backgroundColor: colours.panel,
    },
    checked: {
        borderColor: colours.signal,
    },
    pressed: {
        opacity: 0.8,
    },
    name: {
        color: colours.muted,
        fontFamily: typography.medium,
        fontSize: 30,
        letterSpacing: -1,
    },
    checkedName: {
        color: colours.signal,
    },
    description: {
        flex: 1,
        color: colours.text,
        fontFamily: typography.regular,
        fontSize: 16,
        lineHeight: 23,
    },
    note: {
        marginTop: 22,
    },
});
