import { forwardRef } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    value: string;
    onChangeText: (value: string) => void;
    /** Return submits; there is no separate submit button. */
    onSubmit: (value: string) => void;
    onFocusChange?: (focused: boolean) => void;
    label?: string;
    placeholder?: string;
    /** Allows the text to wrap over several lines (Return still submits). */
    multiline?: boolean;
    minHeight?: number;
    editable?: boolean;
    autoFocus?: boolean;
    /** For non-prose input, e.g. an email address or a numeric code. */
    keyboardType?: TextInputProps['keyboardType'];
    autoCapitalize?: TextInputProps['autoCapitalize'];
    autoComplete?: TextInputProps['autoComplete'];
    accessibilityLabel: string;
    style?: StyleProp<ViewStyle>;
}

/**
 * The answer "LCD": a recessed mono display with a signal-orange caret.
 */
export const Display = forwardRef<TextInput, Props>(({
    value,
    onChangeText,
    onSubmit,
    onFocusChange,
    label = 'INPUT',
    placeholder,
    multiline = true,
    minHeight = 96,
    editable = true,
    autoFocus = false,
    keyboardType,
    autoCapitalize = 'sentences',
    autoComplete,
    accessibilityLabel,
    style,
}, ref) => (
    <View style={[styles.frame, { minHeight }, style]}>
        <Text style={styles.label} accessible={false}>{label}</Text>
        <TextInput
            ref={ref}
            style={styles.input}
            value={value}
            onChangeText={onChangeText}
            onSubmitEditing={event => onSubmit(event.nativeEvent.text)}
            onFocus={() => onFocusChange?.(true)}
            onBlur={() => onFocusChange?.(false)}
            placeholder={placeholder}
            placeholderTextColor={colours.faint}
            selectionColor={colours.signal}
            cursorColor={colours.signal}
            multiline={multiline}
            submitBehavior="blurAndSubmit"
            returnKeyType="done"
            enablesReturnKeyAutomatically
            autoCorrect={false}
            autoCapitalize={autoCapitalize}
            keyboardType={keyboardType}
            autoComplete={autoComplete}
            editable={editable}
            autoFocus={autoFocus}
            textAlignVertical="top"
            underlineColorAndroid="transparent"
            keyboardAppearance="dark"
            accessibilityLabel={accessibilityLabel}
        />
    </View>
));

Display.displayName = 'Display';

const styles = StyleSheet.create({
    frame: {
        backgroundColor: colours.display,
        borderWidth: 1,
        borderColor: colours.line,
        borderRadius: 14,
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 14,
    },
    label: {
        position: 'absolute',
        top: -7,
        left: 12,
        paddingHorizontal: 6,
        backgroundColor: colours.background,
        color: colours.faint,
        fontFamily: typography.monoMedium,
        fontSize: 9.5,
        letterSpacing: 1.4,
    },
    input: {
        color: colours.text,
        fontFamily: typography.mono,
        fontSize: 18,
        lineHeight: 27,
        padding: 0,
        outlineWidth: 0,
    },
});
