import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    children: ReactNode;
    style?: StyleProp<TextStyle>;
}

export type PromptSize = 'large' | 'medium' | 'small';

/** Picks a prompt size from its length, so long passages don't crowd out the answer. */
export const promptSizeFor = (text: string): PromptSize =>
    text.length <= 60 ? 'large' : text.length <= 120 ? 'medium' : 'small';

/** Large prompt text (usually Italian). */
export const Prompt = ({ children, size = 'large', style }: Props & { size?: PromptSize }) => (
    <Text style={[styles.prompt, size === 'medium' && styles.medium, size === 'small' && styles.small, style]}>{children}</Text>
);

/** Small mono cue under a prompt, e.g. "→ translate to english". */
export const Cue = ({ children, style }: Props) => (
    <Text style={[styles.cue, style]}>{children}</Text>
);

/** Plain secondary prose, e.g. explanations. */
export const Note = ({ children, style }: Props) => (
    <Text style={[styles.note, style]}>{children}</Text>
);

export const Strong = ({ children }: Props) => (
    <Text style={styles.strong}>{children}</Text>
);

const styles = StyleSheet.create({
    prompt: {
        color: colours.text,
        fontFamily: typography.medium,
        fontSize: 30,
        lineHeight: 35,
        letterSpacing: -0.6,
    },
    medium: {
        fontSize: 25,
        lineHeight: 30,
        letterSpacing: -0.4,
    },
    small: {
        fontSize: 20,
        lineHeight: 26,
        letterSpacing: -0.2,
    },
    cue: {
        marginTop: 12,
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 20,
    },
    note: {
        color: colours.secondary,
        fontFamily: typography.regular,
        fontSize: 14,
        lineHeight: 21,
    },
    strong: {
        color: colours.text,
        fontFamily: typography.medium,
    },
});
