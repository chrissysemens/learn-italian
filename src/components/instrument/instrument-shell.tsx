import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Animated, Easing, KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';

import type { ExerciseType } from '../../../types';
import { colours } from '../../theme/colours';
import { ChannelStrip } from './channel-strip';
import { KeyRow } from './key';
import type { KeyProps } from './key';
import { Readout } from './readout';

export interface InstrumentShellProps {
    level?: string;
    status?: string;
    onStatus?: () => void;
    channel?: ExerciseType;
    keys?: KeyProps[];
    /**
     * Answer focus mode: the readout and channel strip dim and the keys step
     * away while the learner types (Return submits).
     */
    focused?: boolean;
    onProgress?: () => void;
    onJournal?: () => void;
    onMenu?: () => void;
    children: ReactNode;
}

/** Shared frame for every exercise type: readout, channel strip, body, keys. */
export const InstrumentShell = ({
    level,
    status,
    onStatus,
    channel,
    keys,
    focused = false,
    onProgress,
    onJournal,
    onMenu,
    children,
}: InstrumentShellProps) => {
    const chrome = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        const animation = Animated.timing(chrome, {
            toValue: focused ? 0.18 : 1,
            duration: 260,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
        });
        animation.start();
        return () => animation.stop();
    }, [focused, chrome]);

    // Expo apps are edge-to-edge on Android, so the window no longer resizes for
    // the keyboard: pad the shell instead, so the body can scroll above it.
    return (
        <KeyboardAvoidingView style={styles.container} behavior="padding">
            <Animated.View style={{ opacity: chrome }} pointerEvents={focused ? 'none' : 'auto'}>
                <Readout level={level} status={status} onStatus={onStatus} onProgress={onProgress} onJournal={onJournal} onMenu={onMenu} />
                {channel && (
                    <View style={styles.channel}>
                        <ChannelStrip active={channel} />
                    </View>
                )}
            </Animated.View>

            <ScrollView
                style={styles.body}
                contentContainerStyle={styles.bodyContent}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="interactive"
            >
                {children}
            </ScrollView>

            {keys && keys.length > 0 && !focused && (
                <View style={styles.keys}>
                    <KeyRow keys={keys} />
                </View>
            )}
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colours.background,
    },
    channel: {
        paddingHorizontal: 24,
        marginTop: 16,
    },
    body: {
        flex: 1,
    },
    bodyContent: {
        paddingHorizontal: 24,
        paddingTop: 28,
        paddingBottom: 24,
    },
    keys: {
        paddingHorizontal: 20,
        paddingBottom: 20,
        paddingTop: 8,
    },
});
