import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import type { CefrLevel } from '../../../types';
import { InstrumentShell, Note, Prompt } from '../../components/instrument';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    email?: string;
    level: CefrLevel;
    /** Levels that can be practised, lowest first. */
    levels: CefrLevel[];
    error: string | null;
    onChangeLevel: (level: CefrLevel) => void;
    onAbout: () => void;
    onSignOut: () => void;
    onClose: () => void;
}

export const MenuScreen = ({ email, level, levels, error, onChangeLevel, onAbout, onSignOut, onClose }: Props) => {
    const confirmLevel = (next: CefrLevel) => {
        const ahead = levels.indexOf(next) > levels.indexOf(level);
        Alert.alert(
            ahead ? `Move to ${next}?` : `Go back to ${next}?`,
            [
                ...(ahead ? [`If you haven't finished ${level} yet, ${next} may feel hard.`] : []),
                "You'll start with a new exercise. Your bars for both levels are kept, and you can switch again at any time.",
            ].join('\n\n'),
            [
                { text: 'Cancel', style: 'cancel' },
                { text: ahead ? `Move to ${next}` : `Back to ${next}`, onPress: () => onChangeLevel(next) },
            ],
        );
    };

    return (
        <InstrumentShell
            level={level}
            status="MENU"
            keys={[{ label: 'BACK', glyph: '←', hint: 'Back to the exercise', onPress: onClose, hot: true }]}
        >
            <Prompt>Menu</Prompt>

            <Text style={styles.heading}>YOUR LEVEL</Text>
            <View style={styles.levels} accessibilityRole="radiogroup">
                {levels.map(item => {
                    const current = item === level;
                    return (
                        <Pressable
                            key={item}
                            onPress={() => confirmLevel(item)}
                            disabled={current}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: current }}
                            style={({ pressed }) => [styles.level, current && styles.current, pressed && styles.pressed]}
                        >
                            <Text style={[styles.levelText, current && styles.currentText]}>{item}</Text>
                        </Pressable>
                    );
                })}
            </View>
            {error
                ? <Text style={styles.error}>{error}</Text>
                : <Note style={styles.note}>Switch whenever you like. Your bars for each level are kept.</Note>}

            <View style={styles.rows}>
                <Row label="About Percoso" onPress={onAbout} />
                <Row label="Sign out" detail={email} onPress={onSignOut} />
            </View>
        </InstrumentShell>
    );
};

const Row = ({ label, detail, onPress }: { label: string; detail?: string; onPress: () => void }) => (
    <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
        <Text style={styles.rowLabel}>{label}</Text>
        {detail ? <Text style={styles.rowDetail} numberOfLines={1}>{detail}</Text> : null}
    </Pressable>
);

const styles = StyleSheet.create({
    heading: {
        marginTop: 30,
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 11,
        letterSpacing: 1.2,
    },
    levels: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
        marginTop: 12,
    },
    level: {
        minWidth: 72,
        height: 52,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colours.panelEdge,
        backgroundColor: colours.panel,
    },
    current: {
        borderColor: colours.signal,
        backgroundColor: colours.signal,
    },
    pressed: {
        opacity: 0.7,
    },
    levelText: {
        color: colours.text,
        fontFamily: typography.monoMedium,
        fontSize: 16,
    },
    currentText: {
        color: colours.signalInk,
    },
    note: {
        marginTop: 12,
    },
    error: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 20,
        marginTop: 12,
    },
    rows: {
        marginTop: 34,
        borderTopWidth: 1,
        borderTopColor: colours.line,
    },
    row: {
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: colours.line,
    },
    rowLabel: {
        color: colours.text,
        fontFamily: typography.regular,
        fontSize: 17,
    },
    rowDetail: {
        marginTop: 4,
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 12,
    },
});
