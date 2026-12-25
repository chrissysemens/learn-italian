import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colours } from '../theme/colours';
import { typography } from '../theme/typography';

interface Props {
    onPress: () => void;
    /** For anything the AI has just written. */
    aiNotice?: boolean;
}

/** Says that AI can be wrong, and opens the report screen. */
export const SomethingWrong = ({ onPress, aiNotice = false }: Props) => (
    <View style={styles.container}>
        {aiNotice && <Text style={styles.notice}>Written by AI, so it can make mistakes.</Text>}
        <Pressable
            accessibilityRole="button"
            accessibilityHint="Report a mistake"
            hitSlop={12}
            onPress={onPress}
            style={({ pressed }) => pressed && styles.pressed}
        >
            <Text style={styles.link}>Something wrong?</Text>
        </Pressable>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: 8,
        rowGap: 8,
        marginTop: 34,
    },
    pressed: {
        opacity: 0.6,
    },
    notice: {
        color: colours.muted,
        fontFamily: typography.regular,
        fontSize: 13,
        lineHeight: 20,
    },
    link: {
        color: colours.secondary,
        fontFamily: typography.regular,
        fontSize: 13,
        lineHeight: 20,
        textDecorationLine: 'underline',
    },
});
