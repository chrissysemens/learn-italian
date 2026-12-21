import { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { colours } from '../../theme/colours';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface Props {
    size?: number;
    /** Breathes the LED halo, e.g. while loading. */
    breathing?: boolean;
}

/**
 * The Percoso mark: one continuous road that winds into a "p" (percorso = path).
 * The faint dots are the road already travelled; the orange LED is the learner.
 * Same geometry as assets/logo.svg and scripts/generate-brand-assets.mjs.
 */
export const Mark = ({ size = 96, breathing = false }: Props) => {
    const halo = useRef(new Animated.Value(0.2)).current;

    useEffect(() => {
        if (!breathing) return;
        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(halo, { toValue: 0.45, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
                Animated.timing(halo, { toValue: 0.12, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
            ]),
        );
        animation.start();
        return () => animation.stop();
    }, [breathing, halo]);

    return (
        <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityLabel="Percoso">
            <G transform="translate(-2 -7)">
                <AnimatedCircle cx={52} cy={70} r={12} fill={colours.signal} opacity={halo} />
                <Path
                    d="M44 84 V52 Q44 34 62 34 Q80 34 80 52 Q80 70 62 70 H56"
                    fill="none"
                    stroke={colours.text}
                    strokeWidth={6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
                <Circle cx={44} cy={93.5} r={3} fill={colours.text} opacity={0.3} />
                <Circle cx={44} cy={103} r={3} fill={colours.text} opacity={0.165} />
                <Circle cx={52} cy={70} r={7} fill={colours.signal} />
            </G>
        </Svg>
    );
};
