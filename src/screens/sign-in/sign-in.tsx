import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Mark } from '../../components/brand/mark';
import { KeyRow } from '../../components/instrument';
import { reportError } from '../../services/monitoring/sentry';
import { SignInCancelled, signInWithGoogle } from '../../services/auth/google';
import { EmailSignInScreen } from './email';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

/** Shown when nobody is signed in. Sign-in methods are keys, like the rest of the instrument. */
export const SignInScreen = () => {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [withEmail, setWithEmail] = useState(false);

    const google = async () => {
        setBusy(true);
        setError(null);
        try {
            await signInWithGoogle();
            // App switches screens via the auth listener.
        } catch (err) {
            if (!(err instanceof SignInCancelled)) {
                console.error('Google sign-in failed', err);
                reportError(err, { stage: 'sign-in', method: 'google' });
                setError('Google sign-in failed. Try again.');
            }
        } finally {
            setBusy(false);
        }
    };

    if (withEmail) {
        return <EmailSignInScreen onBack={() => setWithEmail(false)} />;
    }

    return (
        <View style={styles.container}>
            <View style={styles.brand}>
                <Mark size={140} breathing={busy} />
                <Text style={styles.word}>PERCOSO</Text>
                <Text style={styles.tagline}>Il tuo percorso verso l'italiano.</Text>
            </View>

            {error && <Text style={styles.error}>{error}</Text>}

            <View style={styles.keys}>
                <KeyRow
                    keys={[{
                        label: 'CONTINUE WITH GOOGLE',
                        glyph: 'G',
                        hint: 'Sign in with your Google account',
                        onPress: () => void google(),
                        hot: true,
                        busy,
                    }]}
                />
                <View style={styles.gap} />
                <KeyRow
                    keys={[{
                        label: 'CONTINUE WITH EMAIL',
                        glyph: '@',
                        hint: 'Get a sign-in code by email',
                        onPress: () => setWithEmail(true),
                        disabled: busy,
                    }]}
                />
            </View>
            <Text style={styles.small}>Your progress is saved to your account.</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colours.background,
        paddingHorizontal: 24,
        paddingBottom: 24,
        justifyContent: 'flex-end',
    },
    brand: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    word: {
        marginTop: -8,
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 12,
        letterSpacing: 3,
    },
    tagline: {
        marginTop: 22,
        color: colours.secondary,
        fontFamily: typography.regular,
        fontSize: 15,
    },
    error: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
        marginBottom: 14,
        textAlign: 'center',
    },
    keys: {
        marginBottom: 14,
    },
    gap: {
        height: 10,
    },
    small: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 11,
        textAlign: 'center',
    },
});
