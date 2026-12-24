import { memo, useCallback, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { WordSearchPuzzle } from '@percoso/shared';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    puzzle: WordSearchPuzzle;
    selected: number[];
    /** Cells of words already found. They can still be pressed: words may cross. */
    found: number[];
    onToggle: (cell: number) => void;
    disabled?: boolean;
}

/** The word search grid: black on white, orange when pressed, green once found. */
export const LetterGrid = ({ puzzle, selected, found, onToggle, disabled = false }: Props) => {
    const { size, letters } = puzzle;
    const selectedCells = new Set(selected);
    const foundCells = new Set(found);

    // A stable handler, so pressing one letter doesn't redraw all hundred.
    const latest = useRef(onToggle);
    latest.current = onToggle;
    const toggle = useCallback((cell: number) => latest.current(cell), []);

    return (
        <View style={styles.grid}>
            {Array.from({ length: size }, (_, row) => (
                <View key={row} style={styles.row}>
                    {letters.slice(row * size, (row + 1) * size).map((letter, column) => {
                        const cell = row * size + column;
                        return (
                            <Tile
                                key={cell}
                                cell={cell}
                                letter={letter}
                                position={`row ${row + 1}, column ${column + 1}`}
                                selected={selectedCells.has(cell)}
                                found={foundCells.has(cell)}
                                disabled={disabled}
                                onToggle={toggle}
                            />
                        );
                    })}
                </View>
            ))}
        </View>
    );
};

interface TileProps {
    cell: number;
    letter: string;
    position: string;
    selected: boolean;
    found: boolean;
    disabled: boolean;
    onToggle: (cell: number) => void;
}

const Tile = memo(({ cell, letter, position, selected, found, disabled, onToggle }: TileProps) => (
    // The pressable fills the whole square, gaps included, because the letters are small.
    <Pressable
        style={styles.cell}
        onPress={() => onToggle(cell)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${letter}, ${position}${found ? ', found' : ''}`}
        accessibilityState={{ selected, disabled }}
    >
        <View style={[styles.tile, found && styles.found, selected && styles.selected]}>
            <Text style={styles.letter} allowFontScaling={false}>{letter}</Text>
        </View>
    </Pressable>
));

Tile.displayName = 'Tile';

const styles = StyleSheet.create({
    grid: {
        // Wider than the text column, for bigger letters.
        marginHorizontal: -12,
    },
    row: {
        flexDirection: 'row',
    },
    cell: {
        flex: 1,
        aspectRatio: 1,
        padding: 1.5,
    },
    tile: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 5,
        backgroundColor: colours.text,
    },
    found: {
        backgroundColor: colours.correct,
    },
    selected: {
        backgroundColor: colours.signal,
    },
    letter: {
        color: colours.signalInk,
        fontFamily: typography.monoMedium,
        fontSize: 17,
        lineHeight: 22,
    },
});
