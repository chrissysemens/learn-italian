import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

/**
 * In-app splash, shown while the learner loads. Continues the native splash
 * (assets/splash-icon.png: an orange "power LED" in a faint ring on #151618)
 * and adds a breathing glow plus the wordmark.
 */
export const SplashScreen = () => {
    const glow = useRef(new Animated.Value(0.35)).current;

    useEffect(() => {
        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(glow, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
                Animated.timing(glow, { toValue: 0.35, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
            ]),
        );
        animation.start();
        return () => animation.stop();
    }, [glow]);

    return (
        <View style={styles.container} accessibilityLabel="Percoso is loading">
            <View style={styles.ring}>
                <Animated.View style={[styles.halo, { opacity: glow }]} />
                <View style={styles.led} />
            </View>
            <Text style={styles.word}>PERCOSO</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colours.background,
    },
    ring: {
        width: 98,
        height: 98,
        borderRadius: 49,
        borderWidth: 1,
        borderColor: 'rgba(232, 230, 225, 0.22)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    halo: {
        position: 'absolute',
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: colours.signal,
        opacity: 0.35,
        transform: [{ scale: 1 }],
        shadowColor: colours.signal,
        shadowOpacity: 1,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 0 },
    },
    led: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: colours.signal,
    },
    word: {
        marginTop: 28,
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 12,
        letterSpacing: 3,
    },
});
