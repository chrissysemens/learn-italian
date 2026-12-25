import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colours } from '../../theme/colours';
import { HEIGHT, WIDTH } from './draw';
import { drawings } from './drawings';

interface Props {
    id: string;
    /** Read out by screen readers in place of the picture. */
    description: string;
}

/** One of our own pictures, framed. */
export const ScenePicture = ({ id, description }: Props) => (
    <View style={styles.frame} accessible accessibilityRole="image" accessibilityLabel={description}>
        <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
            {drawings[id]?.map((shape, index) => (
                <Path
                    key={index}
                    d={shape.d}
                    stroke={shape.accent ? colours.signal : colours.text}
                    fill={shape.solid ? colours.background : 'none'}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            ))}
        </Svg>
    </View>
);

const styles = StyleSheet.create({
    frame: {
        width: '100%',
        aspectRatio: WIDTH / HEIGHT,
        borderWidth: 1,
        borderColor: colours.line,
        borderRadius: 14,
        overflow: 'hidden',
        backgroundColor: colours.background,
    },
});
