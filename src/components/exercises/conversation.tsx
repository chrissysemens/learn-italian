import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import type { ConversationExerciseContent, ConversationTurn } from '@percoso/shared';

import { speaker } from '../../services/speech/speaker';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';
import { Cue, Display } from '../instrument';

interface Props {
    content: ConversationExerciseContent;
    turns: ConversationTurn[];
    draft: string;
    finished: boolean;
    /** While the partner is replying: the draft shows as sent and input is locked. */
    waiting: boolean;
    onDraftChange: (draft: string) => void;
    onSend: (draft: string) => void;
    onFocusChange?: (focused: boolean) => void;
}

/** Dialogo: a short role-play. Partner lines play aloud; tap one for its meaning (and to hear it again). */
export const ConversationExercise = ({
    content,
    turns,
    draft,
    finished,
    waiting,
    onDraftChange,
    onSend,
    onFocusChange,
}: Props) => {
    const [glossShown, setGlossShown] = useState<number | null>(null);
    const scroll = useRef<ScrollView>(null);

    // Play each new partner line as it arrives; stop when leaving the exercise.
    const last = turns[turns.length - 1];
    useEffect(() => {
        if (last?.speaker === 'partner') void speaker.speak(last.text, { gender: content.partner.gender });
    }, [turns.length, last?.speaker, last?.text, content.partner.gender]);
    useEffect(() => () => void speaker.stop(), []);

    const partnerLabel = content.partner.name.toUpperCase();

    return (
        <View>
            <Cue style={styles.scenario}>{content.scenario}</Cue>
            <Cue style={styles.goal}>→ {content.goal}</Cue>

            <ScrollView
                ref={scroll}
                style={styles.log}
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
            >
                {turns.map((turn, index) => turn.speaker === 'partner' ? (
                    <Pressable
                        key={index}
                        style={styles.line}
                        onPress={() => {
                            setGlossShown(shown => (shown === index ? null : index));
                            void speaker.speak(turn.text, { gender: content.partner.gender });
                        }}
                        accessibilityRole="button"
                        accessibilityHint="Plays the line again and shows its English meaning"
                    >
                        <Text style={styles.speaker}>{partnerLabel} ›</Text>
                        <Text style={styles.partnerText}>{turn.text}</Text>
                        {glossShown === index && turn.gloss && (
                            <Text style={styles.gloss}>“{turn.gloss}”</Text>
                        )}
                    </Pressable>
                ) : (
                    <View key={index} style={styles.line}>
                        <Text style={styles.speaker}>
                            TU ›{turn.hasMistake ? <Text style={styles.mistake}>  ●</Text> : null}
                        </Text>
                        <Text style={styles.learnerText}>{turn.text}</Text>
                    </View>
                ))}

                {waiting && draft.trim() !== '' && (
                    <>
                        <View style={styles.line}>
                            <Text style={styles.speaker}>TU ›</Text>
                            <Text style={styles.learnerText}>{draft.trim()}</Text>
                        </View>
                        <View style={styles.line}>
                            <Text style={styles.speaker}>{partnerLabel} ›</Text>
                            <Text style={styles.typing}>…</Text>
                        </View>
                    </>
                )}
            </ScrollView>

            {finished ? (
                <Cue style={styles.end}>— fine — press ENTER for your review</Cue>
            ) : (
                <Display
                    style={styles.input}
                    value={waiting ? '' : draft}
                    onChangeText={onDraftChange}
                    onSubmit={onSend}
                    onFocusChange={onFocusChange}
                    placeholder="Rispondi in italiano…"
                    editable={!waiting}
                    accessibilityLabel="Your reply in Italian"
                />
            )}
        </View>
    );
};

const styles = StyleSheet.create({
    scenario: {
        marginTop: 0,
        color: colours.secondary,
    },
    goal: {
        marginTop: 6,
    },
    log: {
        marginTop: 18,
        maxHeight: 340,
    },
    line: {
        marginBottom: 14,
    },
    speaker: {
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 11,
        letterSpacing: 1.2,
        marginBottom: 3,
    },
    mistake: {
        color: colours.signal,
    },
    partnerText: {
        color: colours.text,
        fontFamily: typography.medium,
        fontSize: 19,
        lineHeight: 25,
    },
    gloss: {
        marginTop: 4,
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 19,
    },
    learnerText: {
        color: colours.secondary,
        fontFamily: typography.mono,
        fontSize: 16,
        lineHeight: 23,
    },
    typing: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 18,
    },
    input: {
        marginTop: 10,
    },
    end: {
        marginTop: 14,
        color: colours.signal,
    },
});
