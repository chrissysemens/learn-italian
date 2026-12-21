import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    /** AI-generated scene in the house style. Placeholder line-art until available. */
    imageUri?: string;
    accessibilityLabel: string;
    height?: number;
}

/**
 * Framed picture window for Describe exercises.
 *
 * House style for generated images (to brief the image model): thin off-white
 * line-art (#E8E6E1) on the dark surface (#151618), a single signal-orange
 * (#FF6A2B) accent on the subject, no fills, no text, no shading.
 */
export const Scope = ({ imageUri, accessibilityLabel, height = 140 }: Props) => (
    <View style={[styles.frame, { height }]} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
        {imageUri ? (
            <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        ) : (
            <>
                <Svg width="100%" height="100%" viewBox="0 0 300 140" preserveAspectRatio="xMidYMid meet">
                    <Path d="M0 116h300" stroke={colours.line} strokeWidth={1.1} />
                    <Path
                        d="M80 82h130M95 82l-10 34M195 82l10 34M118 70c0 8 5 12 12 12s12-4 12-12zM142 72c6 0 6 7 0 7M165 82V60l5-8h5l5 8v22"
                        stroke={colours.text}
                        strokeWidth={1.1}
                        strokeLinecap="round"
                        fill="none"
                    />
                    <Circle cx={240} cy={42} r={9} stroke={colours.signal} strokeWidth={1.1} fill="none" />
                    <Path
                        d="M240 51v30M240 59l-12 12M240 59l10 13"
                        stroke={colours.signal}
                        strokeWidth={1.1}
                        strokeLinecap="round"
                        fill="none"
                    />
                </Svg>
                <Text style={styles.tag}>IMG · PLACEHOLDER</Text>
            </>
        )}
    </View>
);

const styles = StyleSheet.create({
    frame: {
        borderWidth: 1,
        borderColor: colours.line,
        borderRadius: 14,
        overflow: 'hidden',
        backgroundColor: colours.background,
    },
    tag: {
        position: 'absolute',
        right: 10,
        bottom: 8,
        color: colours.faint,
        fontFamily: typography.mono,
        fontSize: 9,
        letterSpacing: 1.2,
    },
});
