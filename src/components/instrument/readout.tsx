import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    /** CEFR level shown after the wordmark, e.g. "A1". */
    level?: string;
    /** Right-hand readout, e.g. "08 / 12" or "REVIEW". */
    status?: string;
    /** Makes the status readout tappable, e.g. to open today's score. */
    onStatus?: () => void;
    /** Opens the progress mixer. Hidden when omitted. */
    onProgress?: () => void;
    /** Opens the learning journal. Hidden when omitted. */
    onJournal?: () => void;
    /** Opens the menu. Hidden when omitted. */
    onMenu?: () => void;
}

/**
 * Top strip of the instrument: power LED, wordmark, level and a status readout.
 * Navigation stays minimal (menu, journal, progress), as per the TODO.
 */
export const Readout = ({ level, status, onStatus, onProgress, onJournal, onMenu }: Props) => (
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
            {status && (onStatus ? (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Today's score, ${status.replace('/', 'of')}`}
                    hitSlop={{ top: 14, bottom: 14, left: 12, right: 8 }}
                    onPress={onStatus}
                >
                    <Text style={styles.status}>{status}</Text>
                </Pressable>
            ) : (
                <Text style={styles.status}>{status}</Text>
            ))}
            {onJournal && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Learning journal"
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 8 }}
                    onPress={onJournal}
                    style={styles.journalIcon}
                >
                    {/* Cropped to the drawing, so it lines up with the tallest meter bar. */}
                    <Svg width={14.7} height={12} viewBox="2 3.6 20 16.3" fill="none" accessible={false}>
                        <Path
                            d="M12 6C10 5 7 4.5 3 4.5V18c4 0 7 .3 9 1 2-.7 5-1 9-1V4.5c-4 0-7 .5-9 1.5Z M12 6v13"
                            stroke={colours.text}
                            strokeWidth={1.8}
                            strokeLinejoin="round"
                        />
                    </Svg>
                </Pressable>
            )}
            {onProgress && (
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Progress"
                    hitSlop={{ top: 12, bottom: 12, left: 8, right: 12 }}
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
    journalIcon: {
        height: 14,
        justifyContent: 'flex-end',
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
