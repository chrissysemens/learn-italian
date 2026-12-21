import { Cue, Display, Prompt, Scope } from '../instrument';

/** UI content for a "describe" exercise. No shared schema yet. */
export interface DescribeContent {
    /** E.g. "Descrivi la scena." */
    instruction: string;
    /** Short description of the scene, for screen readers and the image brief. */
    scene: string;
    /** Generated image URL; a placeholder is drawn until image generation exists. */
    imageUri?: string;
    /** Words or structures the learner should try to use. */
    targets: string[];
    /** E.g. "≥ 2 sentences". */
    requirement?: string;
}

interface Props {
    content: DescribeContent;
    value: string;
    onChange: (value: string) => void;
    onSubmit: (value: string) => void;
    onFocusChange?: (focused: boolean) => void;
    editable?: boolean;
}

export const DescribeExercise = ({ content, value, onChange, onSubmit, onFocusChange, editable = true }: Props) => (
    <>
        <Scope imageUri={content.imageUri} accessibilityLabel={content.scene} />
        <Prompt size="medium" style={{ marginTop: 22 }}>{content.instruction}</Prompt>
        <Cue>
            {[content.requirement, ...content.targets].filter(Boolean).join(' · ')}
        </Cue>
        <Display
            style={{ marginTop: 26 }}
            minHeight={118}
            value={value}
            onChangeText={onChange}
            onSubmit={onSubmit}
            onFocusChange={onFocusChange}
            placeholder="Al bar c'è…"
            editable={editable}
            accessibilityLabel="Your description in Italian"
        />
    </>
);
