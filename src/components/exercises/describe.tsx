import type { DescribeExerciseContent } from '@percoso/shared';

import { Cue, Display, Prompt } from '../instrument';
import { ScenePicture } from '../scenes/scene-picture';

interface Props {
    content: DescribeExerciseContent;
    value: string;
    onChange: (value: string) => void;
    onSubmit: (value: string) => void;
    onFocusChange?: (focused: boolean) => void;
    editable?: boolean;
}

export const DescribeExercise = ({ content, value, onChange, onSubmit, onFocusChange, editable = true }: Props) => (
    <>
        <ScenePicture id={content.scene.id} description={content.scene.description} />
        <Prompt size="medium" style={{ marginTop: 22 }}>{content.question}</Prompt>
        <Cue>→ {content.instruction}</Cue>
        <Display
            style={{ marginTop: 26 }}
            minHeight={96}
            value={value}
            onChangeText={onChange}
            onSubmit={onSubmit}
            onFocusChange={onFocusChange}
            placeholder="In Italian…"
            editable={editable}
            accessibilityLabel="Your description in Italian"
        />
    </>
);
