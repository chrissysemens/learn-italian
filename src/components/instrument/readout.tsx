import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    /** CEFR level shown after the wordmark, e.g. "A1". */
    level?: string;
    /** Right-hand readout, e.g. "08 / 12" or "REVIEW". */
    status?: string;
    /** Opens the progress mixer. Hidden when omitted. */
    onProgress?: () => void;
    /** Opens the menu. Hidden when omitted. */
    onMenu?: () => void;
}

/**
 * Top strip of the instrument: power LED, wordmark, level and a status readout.
 * Navigation stays minimal (menu, progress), as per the TODO.
 */
export const Readout = ({ level, status, onProgress, onMenu }: Props) => (
    <View style={styles.container}>
        <View style={styles.left}>
            {onMenu && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Menu"
                    hitSlop={12}
                    onPress={onMenu}
                    style={styles.menu}
                >
                    <View style={styles.menuLine} />
                    <View style={[styles.menuLine, styles.menuLineShort]} />
                </Pressable>
            )}
            <View style={styles.led} />
            <Text style={styles.word}>PERCOSO</Text>
            {level && <Text style={styles.level}>{level}</Text>}
        </View>

        <View style={styles.right}>
            {status && <Text style={styles.status}>{status}</Text>}
            {onProgress && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Progress"
                    hitSlop={12}
                    onPress={onProgress}
                    style={styles.meterIcon}
                >
                    {[6, 12, 9].map((height, index) => (
                        <View key={index} style={[styles.meterBar, { height }]} />
                    ))}
                </Pressable>
            )}
        </View>
    </View>
);

const styles = StyleSheet.create({
    container: {
        width: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 24,
        paddingVertical: 10,
    },
    left: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    right: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    menu: {
        gap: 4,
        marginRight: 10,
    },
    menuLine: {
        width: 16,
        height: 1.5,
        backgroundColor: colours.muted,
    },
    menuLineShort: {
        width: 10,
    },
    led: {
        width: 7,
        height: 7,
        borderRadius: 3.5,
        backgroundColor: colours.signal,
        shadowColor: colours.signal,
        shadowOpacity: 0.9,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 0 },
    },
    word: {
        color: colours.text,
        fontFamily: typography.monoMedium,
        fontSize: 11,
        letterSpacing: 1.2,
    },
    level: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 11,
        letterSpacing: 1.2,
    },
    status: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 11,
        letterSpacing: 1.2,
    },
    meterIcon: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 2,
        height: 14,
    },
    meterBar: {
        width: 3,
        backgroundColor: colours.text,
        borderRadius: 1,
    },
});
