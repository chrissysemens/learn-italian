import { Cue, Display, Listen, Prompt, promptSizeFor } from '../instrument';

export type TranslationDirection = 'en_it' | 'it_en';

interface Props {
    direction: TranslationDirection;
    /** Source sentence to translate. */
    text: string;
    /** Optional generated instruction; falls back to a direction cue. */
    instruction?: string;
    value: string;
    onChange: (value: string) => void;
    onSubmit: (value: string) => void;
    onFocusChange?: (focused: boolean) => void;
    editable?: boolean;
}

/** Translate EN → IT and IT → EN share one composition; only the cue and target language differ. */
export const TranslateExercise = ({
    direction,
    text,
    instruction,
    value,
    onChange,
    onSubmit,
    onFocusChange,
    editable = true,
}: Props) => {
    const toItalian = direction === 'en_it';

    return (
        <>
            <Prompt size={promptSizeFor(text)}>{text}</Prompt>
            {!toItalian && <Listen text={text} />}
            <Cue>→ {instruction ?? (toItalian ? 'scrivi in italiano' : 'translate to english')}</Cue>
            <Display
                style={{ marginTop: 26 }}
                // Room for a translation roughly as long as the source; grows further as you type.
                minHeight={Math.min(260, Math.max(120, Math.round(text.length * 1.3)))}
                value={value}
                onChangeText={onChange}
                onSubmit={onSubmit}
                onFocusChange={onFocusChange}
                placeholder={toItalian ? 'In italiano…' : 'In English…'}
                editable={editable}
                accessibilityLabel={toItalian ? 'Your Italian translation' : 'Your English translation'}
            />
        </>
    );
};
