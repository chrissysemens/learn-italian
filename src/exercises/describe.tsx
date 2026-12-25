import {
    describeContentSchema,
    describeEvaluationSchema,
    type DescribeEvaluation,
    type DescribeExerciseContent,
} from '@percoso/shared';
import { View } from 'react-native';

import { DescribeExercise } from '../components/exercises/describe';
import { ReviewExercise } from '../components/exercises/review';
import type { ReviewMark } from '../components/exercises/review';
import { Note, Strong } from '../components/instrument';
import { drawings } from '../components/scenes/drawings';
import { ScenePicture } from '../components/scenes/scene-picture';
import { toDomainEvaluation } from '../services/exercise/to-domain-evaluation';
import { defineExercise } from './exercise-module';
import { categoryLabel } from './translate';

/** Descrivi: write about a picture. The Italian is marked, not how the picture is read. */
export const describeExercise = defineExercise<DescribeExerciseContent, string, DescribeEvaluation>({
    type: 'describe',
    // The functions may know a newer picture than this version of the app.
    contentSchema: describeContentSchema.refine(content => content.scene.id in drawings, 'Unknown picture'),
    resultSchema: describeEvaluationSchema,
    promptOf: content => content.question,
    competencyIdsOf: content => content.competencyIds,
    emptyAnswer: () => '',
    isAnswerReady: answer => answer.trim().length > 0,
    evaluationPayload: content => ({
        question: content.question,
        scene: content.scene,
    }),
    answerPayload: value => ({ type: 'describe', value: value.trim() }),
    toEvaluation: toDomainEvaluation,
    View: ({ content, answer, onChange, onSubmit, onFocusChange, editable }) => (
        <DescribeExercise
            content={content}
            value={answer}
            onChange={onChange}
            onSubmit={onSubmit}
            onFocusChange={onFocusChange}
            editable={editable}
        />
    ),
    Review: ({ content, answer, result, meters }) => (
        <View>
            <ScenePicture id={content.scene.id} description={content.scene.description} />
            <View style={{ marginTop: 22 }}>
                <ReviewExercise
                    source={content.question}
                    learnerText={answer.trim()}
                    score={result.score}
                    marks={result.detectedErrors.map((item): ReviewMark => ({
                        learnerForm: item.learnerForm,
                        correctedForm: item.correctedForm,
                        explanation: item.explanation,
                        label: categoryLabel(item.category),
                        range: item.range,
                    }))}
                    corrected={result.correctedAnswer}
                    meters={meters}
                    feedback={result.aboutPicture ? result.feedback : `Not about the picture: ${result.feedback}`}
                />
            </View>
            <Note style={{ marginTop: 26 }}>
                <Strong>Useful words: </Strong>
                {content.scene.words.map(word => `${word.italian} (${word.english})`).join(', ')}
            </Note>
        </View>
    ),
});
