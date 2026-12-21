import { StyleSheet, Text, View } from 'react-native';

import { Mark } from '../../components/brand/mark';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

/**
 * In-app splash, shown while the learner loads. Continues the native splash
 * (assets/splash-icon.png, the same mark on #151618) with a breathing LED and
 * the wordmark. Size 200 matches the native splash imageWidth, so there is no jump.
 */
export const SplashScreen = () => (
    <View style={styles.container} accessibilityLabel="Percoso is loading">
        <Mark size={200} breathing />
        <Text style={styles.word}>PERCOSO</Text>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colours.background,
    },
    word: {
        marginTop: -12,
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 12,
        letterSpacing: 3,
    },
});
