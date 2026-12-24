import type { PlacedWord } from '@percoso/shared';
import { Cue, Display, Listen, Note, Prompt, Strong } from '../instrument';

/** asking → right, or wrong (try again) → shown. */
export type MeaningStage = 'asking' | 'wrong' | 'right' | 'shown';

interface Props {
    word: PlacedWord;
    stage: MeaningStage;
    value: string;
    onChange: (value: string) => void;
    onSubmit: (value: string) => void;
    onFocusChange: (focused: boolean) => void;
}

/** After finding a word: what does it mean in English? */
export const WordMeaning = ({ word, stage, value, onChange, onSubmit, onFocusChange }: Props) => {
    const answered = stage === 'right' || stage === 'shown';

    return (
        <>
            <Prompt>{word.italian}</Prompt>
            <Listen text={word.italian} />
            <Cue>→ what does it mean in English?</Cue>
            <Display
                style={{ marginTop: 26 }}
                minHeight={64}
                value={value}
                onChangeText={onChange}
                onSubmit={onSubmit}
                onFocusChange={onFocusChange}
                placeholder="In English…"
                autoCapitalize="none"
                multiline={false}
                editable={!answered}
                accessibilityLabel="The meaning in English"
            />
            {stage === 'wrong' && (
                <Note style={{ marginTop: 16 }}>Not quite. Have another go, or tap SHOW ME.</Note>
            )}
            {stage === 'right' && (
                <Note style={{ marginTop: 16 }}><Strong>Esatto!</Strong> {word.italian} = {word.meanings.join(', ')}</Note>
            )}
            {stage === 'shown' && (
                <Note style={{ marginTop: 16 }}>{word.italian} = <Strong>{word.meanings.join(', ')}</Strong></Note>
            )}
        </>
    );
};
