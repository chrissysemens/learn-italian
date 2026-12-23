import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native';

import { Cue, Display, KeyRow, Prompt } from '../../components/instrument';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    onSave: (firstName: string) => Promise<void>;
}

/** One-time step for learners without a name (e.g. email sign-in). */
export const NameScreen = ({ onSave }: Props) => {
    const [name, setName] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const ready = name.trim().length > 0;

    const save = async (value: string) => {
        const trimmed = value.trim().slice(0, 40);
        if (!trimmed || busy) return;
        setBusy(true);
        setError(null);
        try {
            await onSave(trimmed);
        } catch (err) {
            console.error('Saving name failed', err);
            setError('Could not save. Try again.');
            setBusy(false);
        }
    };

    return (
        <KeyboardAvoidingView style={styles.container} behavior="padding">
            <View style={styles.body}>
                <Prompt>Come ti chiami?</Prompt>
                <Cue>→ what's your name?</Cue>
                <Display
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    onSubmit={value => void save(value)}
                    placeholder="Mi chiamo…"
                    label="NOME"
                    multiline={false}
                    minHeight={64}
                    autoCapitalize="words"
                    autoComplete="given-name"
                    editable={!busy}
                    autoFocus
                    accessibilityLabel="Your first name"
                />
                {error && <Text style={styles.error}>{error}</Text>}
            </View>
            <KeyRow
                keys={[{
                    label: 'ENTER',
                    glyph: '⏎',
                    hint: 'Save your name',
                    onPress: () => void save(name),
                    hot: true,
                    busy,
                    disabled: !ready,
                }]}
            />
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colours.background,
        padding: 24,
    },
    body: {
        flex: 1,
        justifyContent: 'center',
    },
    input: {
        marginTop: 26,
    },
    error: {
        marginTop: 14,
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
    },
});
