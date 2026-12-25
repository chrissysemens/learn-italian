import { REPORT_NOTE_MAX_CHARS } from '@percoso/shared';
import type { ReportReason, ReportSource } from '@percoso/shared';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { Display, InstrumentShell, Note, Prompt } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { reportErrorMessage } from '../../services/report/send-report';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    level: string;
    source: ReportSource;
    /** Rejects if the report couldn't be sent. */
    onSend: (reason: ReportReason, note: string) => Promise<void>;
    onClose: () => void;
}

const ITALIAN = { reason: 'italian_wrong', label: 'The Italian is wrong' } as const;
const ANSWER = { reason: 'answer_right', label: 'My answer was right' } as const;
const OTHER = { reason: 'other', label: 'Something else' } as const;

const REASONS: Record<ReportSource, { reason: ReportReason; label: string }[]> = {
    review: [ITALIAN, ANSWER, { reason: 'explanation_wrong', label: 'The explanation is wrong' }, OTHER],
    lesson: [ITALIAN, { reason: 'explanation_wrong', label: 'The explanation is wrong' }, OTHER],
    word_search: [ITALIAN, ANSWER, { reason: 'explanation_wrong', label: 'The meaning is wrong' }, OTHER],
};

/** "Something wrong?": pick a reason, add a note if you like, send. */
export const ReportScreen = ({ level, source, onSend, onClose }: Props) => {
    const [reason, setReason] = useState<ReportReason | null>(null);
    const [note, setNote] = useState('');
    const [focused, setFocused] = useState(false);
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const send = async () => {
        if (!reason || sending) return;
        Keyboard.dismiss();
        setSending(true);
        setError(null);
        try {
            await onSend(reason, note.trim());
            setSent(true);
        } catch (err) {
            setError(reportErrorMessage(err));
        } finally {
            setSending(false);
        }
    };

    if (sent) {
        return (
            <InstrumentShell
                level={level}
                status="REPORT"
                keys={[{ label: 'BACK', glyph: '←', hint: 'Back to where you were', onPress: onClose, hot: true }]}
            >
                <Prompt>Grazie!</Prompt>
                <Note style={styles.intro}>We'll check it. Reports like this make Percoso better for everyone.</Note>
            </InstrumentShell>
        );
    }

    const keys: KeyProps[] = [
        { label: 'BACK', glyph: '←', hint: 'Back without sending', onPress: onClose, disabled: sending },
        { label: sending ? 'SENDING' : 'SEND', glyph: '→', hint: 'Send the report', onPress: () => void send(), hot: true, busy: sending, disabled: !reason, span: 2 },
    ];

    return (
        <InstrumentShell level={level} status="REPORT" keys={keys} focused={focused}>
            <Prompt size="medium">What's wrong?</Prompt>
            <Note style={styles.intro}>We'll get a copy of this exercise and your answer with your report.</Note>

            <View style={styles.reasons} accessibilityRole="radiogroup">
                {REASONS[source].map(item => {
                    const checked = item.reason === reason;
                    return (
                        <Pressable
                            key={item.reason}
                            onPress={() => setReason(item.reason)}
                            disabled={sending}
                            accessibilityRole="radio"
                            accessibilityState={{ checked }}
                            style={({ pressed }) => [styles.reason, checked && styles.checked, pressed && styles.pressed]}
                        >
                            <Text style={styles.label}>{item.label}</Text>
                        </Pressable>
                    );
                })}
            </View>

            <Display
                label="NOTE (OPTIONAL)"
                value={note}
                onChangeText={value => setNote(value.slice(0, REPORT_NOTE_MAX_CHARS))}
                onSubmit={() => Keyboard.dismiss()}
                onFocusChange={setFocused}
                placeholder="What should it say?"
                editable={!sending}
                accessibilityLabel="Note, optional"
            />
            {error && <Text style={styles.error}>{error}</Text>}
        </InstrumentShell>
    );
};

const styles = StyleSheet.create({
    intro: {
        marginTop: 12,
    },
    reasons: {
        marginTop: 24,
        marginBottom: 28,
        gap: 10,
    },
    reason: {
        paddingHorizontal: 18,
        paddingVertical: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colours.panelEdge,
        backgroundColor: colours.panel,
    },
    checked: {
        borderColor: colours.signal,
    },
    pressed: {
        opacity: 0.8,
    },
    label: {
        color: colours.text,
        fontFamily: typography.regular,
        fontSize: 16,
        lineHeight: 23,
    },
    error: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 20,
        marginTop: 16,
    },
});
