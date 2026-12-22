import { useState } from 'react';
import { Pressable } from 'react-native';

import type { RespondExerciseContent } from '@percoso/shared';

import { Cue, Display, Listen, Prompt, promptSizeFor } from '../instrument';

export type RespondContent = Pick<RespondExerciseContent, 'question' | 'gloss' | 'instruction' | 'starter'>;

interface Props {
    content: RespondContent;
    value: string;
    onChange: (value: string) => void;
    onSubmit: (value: string) => void;
    onFocusChange?: (focused: boolean) => void;
    editable?: boolean;
}

/** Rispondi: an Italian question (readable and playable) answered in Italian. */
export const RespondExercise = ({ content, value, onChange, onSubmit, onFocusChange, editable = true }: Props) => {
    const [showGloss, setShowGloss] = useState(false);

    return (
        <>
            <Pressable
                onPress={() => setShowGloss(shown => !shown)}
                accessibilityRole="button"
                accessibilityHint="Shows the English meaning"
            >
                <Prompt size={promptSizeFor(content.question)}>{content.question}</Prompt>
                {showGloss && <Cue>“{content.gloss}”</Cue>}
            </Pressable>
            <Listen text={content.question} />
            <Cue>→ {content.instruction}</Cue>
            <Display
                style={{ marginTop: 26 }}
                value={value}
                onChangeText={onChange}
                onSubmit={onSubmit}
                onFocusChange={onFocusChange}
                placeholder={content.starter ?? 'In italiano…'}
                editable={editable}
                accessibilityLabel="Your answer in Italian"
            />
        </>
    );
};
