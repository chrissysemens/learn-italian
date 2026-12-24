import { Pressable, StyleSheet, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    onPress: () => void;
    disabled?: boolean;
}

/** The teacher's hat: swaps the exercise for a short lesson on it. */
export const TeachMe = ({ onPress, disabled = false }: Props) => (
    <Pressable
        accessibilityRole="button"
        accessibilityLabel="Teach me"
        accessibilityHint="Shows a short lesson for this exercise, without the answer"
        accessibilityState={{ disabled }}
        disabled={disabled}
        hitSlop={12}
        onPress={onPress}
        style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dim]}
    >
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" accessible={false}>
            <Path
                d="M12 5 2 9.5 12 14l10-4.5L12 5Z M6 11.5V16c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-4.5 M22 9.5V15"
                stroke={colours.secondary}
                strokeWidth={1.4}
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </Svg>
        <Text style={styles.label}>TEACH ME</Text>
    </Pressable>
);

const styles = StyleSheet.create({
    button: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-end',
        gap: 8,
        marginBottom: 18,
    },
    dim: {
        opacity: 0.4,
    },
    label: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 11,
        letterSpacing: 1.2,
    },
});
