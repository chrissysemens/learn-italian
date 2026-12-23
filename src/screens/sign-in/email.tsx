import { FirebaseError } from 'firebase/app';
import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native';

import { Cue, Display, KeyRow, Prompt } from '../../components/instrument';
import { requestEmailCode, verifyEmailCode } from '../../services/auth/email-code';
import { reportError } from '../../services/monitoring/sentry';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    onBack: () => void;
}

/** The functions send learner-facing messages for expected failures (wrong code, too many tries…). */
const messageFor = (error: unknown, fallback: string) =>
    error instanceof FirebaseError && error.code !== 'functions/internal' && error.message
        ? error.message
        : fallback;

/** Email sign-in: address → 6-digit code from the email → signed in. */
export const EmailSignInScreen = ({ onBack }: Props) => {
    const [step, setStep] = useState<'email' | 'code'>('email');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const emailReady = /^\S+@\S+\.\S+$/.test(email.trim());
    const codeReady = /^\d{6}$/.test(code.trim());

    const send = async () => {
        if (!emailReady || busy) return;
        setBusy(true);
        setError(null);
        try {
            await requestEmailCode(email.trim());
            setStep('code');
            setCode('');
        } catch (err) {
            console.error('Requesting email code failed', err);
            reportError(err, { stage: 'sign-in', method: 'email-request' });
            setError(messageFor(err, 'Could not send the code. Try again.'));
        } finally {
            setBusy(false);
        }
    };

    const verify = async () => {
        if (!codeReady || busy) return;
        setBusy(true);
        setError(null);
        try {
            await verifyEmailCode(email.trim(), code.trim());
            // App switches screens via the auth listener.
        } catch (err) {
            console.error('Verifying email code failed', err);
            if (!(err instanceof FirebaseError && err.code === 'functions/permission-denied')) {
                reportError(err, { stage: 'sign-in', method: 'email-verify' });
            }
            setError(messageFor(err, 'Could not sign in. Try again.'));
            setBusy(false);
        }
    };

    return (
        <KeyboardAvoidingView style={styles.container} behavior="padding">
            <View style={styles.body}>
                {step === 'email' ? (
                    <>
                        <Prompt>La tua email?</Prompt>
                        <Cue>→ we'll email you a 6-digit code</Cue>
                        <Display
                            style={styles.input}
                            value={email}
                            onChangeText={setEmail}
                            onSubmit={() => void send()}
                            placeholder="nome@esempio.it"
                            label="EMAIL"
                            multiline={false}
                            minHeight={64}
                            keyboardType="email-address"
                            autoCapitalize="none"
                            autoComplete="email"
                            editable={!busy}
                            autoFocus
                            accessibilityLabel="Your email address"
                        />
                    </>
                ) : (
                    <>
                        <Prompt>Controlla la posta</Prompt>
                        <Cue>→ enter the code sent to {email.trim()}</Cue>
                        <Display
                            style={styles.input}
                            value={code}
                            onChangeText={value => setCode(value.replace(/\D/g, '').slice(0, 6))}
                            onSubmit={() => void verify()}
                            placeholder="000000"
                            label="CODE"
                            multiline={false}
                            minHeight={64}
                            keyboardType="number-pad"
                            autoCapitalize="none"
                            autoComplete="one-time-code"
                            editable={!busy}
                            autoFocus
                            accessibilityLabel="Six-digit code"
                        />
                        <Text style={styles.link} onPress={() => void send()} accessibilityRole="button">
                            Didn't get it? Send again
                        </Text>
                    </>
                )}
                {error && <Text style={styles.error}>{error}</Text>}
            </View>

            <KeyRow
                keys={[
                    {
                        label: 'BACK',
                        glyph: '←',
                        hint: step === 'email' ? 'Back to sign-in options' : 'Use a different email',
                        onPress: () => {
                            setError(null);
                            if (step === 'code') setStep('email');
                            else onBack();
                        },
                        disabled: busy,
                    },
                    step === 'email'
                        ? {
                            label: 'SEND CODE',
                            glyph: '⏎',
                            hint: 'Email me a sign-in code',
                            onPress: () => void send(),
                            hot: true,
                            busy,
                            disabled: !emailReady,
                            span: 2,
                        }
                        : {
                            label: 'ENTER',
                            glyph: '⏎',
                            hint: 'Sign in with this code',
                            onPress: () => void verify(),
                            hot: true,
                            busy,
                            disabled: !codeReady,
                            span: 2,
                        },
                ]}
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
    link: {
        marginTop: 16,
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 12,
        textDecorationLine: 'underline',
    },
    error: {
        marginTop: 14,
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
    },
});
