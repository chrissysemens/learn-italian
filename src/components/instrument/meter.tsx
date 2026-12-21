import { StyleSheet, Text, View } from 'react-native';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    label: string;
    /** 0..1 */
    value: number;
    /** Highlights the leading segment in signal orange (weak or just dropped). */
    warn?: boolean;
    /** Right-hand readout. Defaults to the value as 0–100. */
    readout?: string;
    /** Not yet practised: drawn dimmed with a dash readout. */
    idle?: boolean;
    segments?: number;
}

/** Segmented level meter, used for competency mastery. */
export const Meter = ({ label, value, warn = false, readout, idle = false, segments = 10 }: Props) => {
    const clamped = Math.min(1, Math.max(0, value));
    const filled = Math.round(clamped * segments);

    return (
        <View
            style={[styles.row, idle && styles.idle]}
            accessible
            accessibilityLabel={idle ? `${label}: not practised yet` : `${label}: ${Math.round(clamped * 100)} percent`}
        >
            <Text style={styles.label} numberOfLines={1}>{label.toUpperCase()}</Text>
            <View style={styles.bar}>
                {Array.from({ length: segments }, (_, index) => (
                    <View
                        key={index}
                        style={[
                            styles.segment,
                            index < filled && styles.filled,
                            warn && index === filled - 1 && styles.warn,
                        ]}
                    />
                ))}
            </View>
            <Text style={styles.readout}>{idle ? '—' : readout ?? Math.round(clamped * 100)}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    label: {
        flex: 1,
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 11,
        letterSpacing: 0.6,
    },
    bar: {
        width: '48%',
        flexDirection: 'row',
        gap: 3,
    },
    segment: {
        flex: 1,
        height: 14,
        borderRadius: 2,
        backgroundColor: colours.meterOff,
    },
    filled: {
        backgroundColor: colours.text,
    },
    warn: {
        backgroundColor: colours.signal,
    },
    idle: {
        opacity: 0.45,
    },
    readout: {
        width: 30,
        textAlign: 'right',
        color: colours.text,
        fontFamily: typography.mono,
        fontSize: 11,
    },
});
