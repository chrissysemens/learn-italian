import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

export interface KeyProps {
    label: string;
    glyph: string;
    /** Explains the key. Revealed by long press, and always read by screen readers. */
    hint: string;
    onPress: () => void;
    hot?: boolean;
    disabled?: boolean;
    /**
     * A request is in flight: the key stays bright (not greyed out), can't be
     * pressed, and shows a small spinner in place of its glyph.
     */
    busy?: boolean;
    /** Relative width inside a KeyRow. */
    span?: number;
}

/**
 * A hardware-style key. Tap performs the action; long press only reveals what
 * the key does, without acting (see TODO "Icon interactions").
 */
export const Key = ({ label, glyph, hint, onPress, hot = false, disabled = false, busy = false, span = 1 }: KeyProps) => {
    const [revealed, setRevealed] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => () => {
        if (timer.current) clearTimeout(timer.current);
    }, []);

    const reveal = () => {
        setRevealed(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setRevealed(false), 1800);
    };

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityHint={hint}
            accessibilityState={{ disabled: disabled || busy, busy }}
            disabled={disabled || busy}
            onPress={onPress}
            onLongPress={reveal}
            delayLongPress={350}
            style={({ pressed }) => [
                styles.key,
                { flex: span },
                hot && styles.hot,
                pressed && (hot ? styles.hotPressed : styles.pressed),
                disabled && !busy && styles.disabled,
            ]}
        >
            <Text style={[styles.label, hot && styles.hotText]} numberOfLines={revealed ? 2 : 1}>
                {revealed ? hint.toUpperCase() : label}
            </Text>
            <View style={styles.glyphRow}>
                {busy ? (
                    <ActivityIndicator
                        size="small"
                        color={hot ? colours.signalInk : colours.muted}
                        style={styles.spinner}
                        accessibilityLabel="Working"
                    />
                ) : (
                    <Text style={[styles.glyph, hot && styles.hotText]}>{glyph}</Text>
                )}
            </View>
        </Pressable>
    );
};

interface RowProps {
    keys: KeyProps[];
}

export const KeyRow = ({ keys }: RowProps) => (
    <View style={styles.row}>
        {keys.map(key => <Key key={key.label} {...key} />)}
    </View>
);

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        gap: 10,
    },
    key: {
        height: 62,
        borderRadius: 12,
        backgroundColor: colours.panel,
        borderWidth: 1,
        borderColor: colours.panelEdge,
        paddingHorizontal: 11,
        paddingVertical: 9,
        justifyContent: 'space-between',
    },
    pressed: {
        backgroundColor: colours.buttonPressed,
        transform: [{ translateY: 1 }],
    },
    hot: {
        backgroundColor: colours.signal,
        borderColor: colours.signal,
    },
    hotPressed: {
        opacity: 0.85,
        transform: [{ translateY: 1 }],
    },
    disabled: {
        opacity: 0.4,
    },
    label: {
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 9.5,
        letterSpacing: 1.2,
    },
    glyphRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
    },
    glyph: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 13,
    },
    spinner: {
        transform: [{ scale: 0.8 }],
        height: 16,
    },
    hotText: {
        color: colours.signalInk,
    },
});
