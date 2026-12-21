import { useState } from 'react';
import { Pressable } from 'react-native';

import { Cue, Display, Prompt } from '../instrument';

/** UI content for a "respond" exercise. No shared schema yet; mirrors what generation will need to return. */
export interface RespondContent {
    /** The question, in Italian. */
    question: string;
    /** English gloss, revealed by tapping the question. */
    gloss?: string;
    /** E.g. "answer in a full sentence". */
    instruction: string;
    /** Sentence starter shown as the placeholder, e.g. "Ieri sera ho…". */
    starter?: string;
}

interface Props {
    content: RespondContent;
    value: string;
    onChange: (value: string) => void;
    onSubmit: (value: string) => void;
    onFocusChange?: (focused: boolean) => void;
    editable?: boolean;
}

export const RespondExercise = ({ content, value, onChange, onSubmit, onFocusChange, editable = true }: Props) => {
    const [showGloss, setShowGloss] = useState(false);

    return (
        <>
            <Pressable
                disabled={!content.gloss}
                onPress={() => setShowGloss(shown => !shown)}
                accessibilityRole={content.gloss ? 'button' : undefined}
                accessibilityHint={content.gloss ? 'Shows the English meaning' : undefined}
            >
                <Prompt>{content.question}</Prompt>
                {showGloss && content.gloss && <Cue>“{content.gloss}”</Cue>}
            </Pressable>
            <Cue>→ {content.instruction}</Cue>
            <Display
                style={{ marginTop: 30 }}
                value={value}
                onChangeText={onChange}
                onSubmit={onSubmit}
                onFocusChange={onFocusChange}
                placeholder={content.starter}
                editable={editable}
                accessibilityLabel="Your answer in Italian"
            />
        </>
    );
};
