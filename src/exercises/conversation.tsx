import {
    conversationContentSchema,
    conversationEvaluationSchema,
    conversationLimits,
    type ConversationEvaluation,
    type ConversationExerciseContent,
    type ConversationTurn,
} from '@percoso/shared';

import { ConversationExercise } from '../components/exercises/conversation';
import { ReviewExercise } from '../components/exercises/review';
import type { ReviewMark, ReviewTurn } from '../components/exercises/review';
import { requestPartnerReply } from '../services/exercise/converse-turn';
import { defineExercise } from './exercise-module';
import { categoryLabel } from './translate';

export interface ConversationAnswer {
    turns: ConversationTurn[];
    draft: string;
    finished: boolean;
}

const learnerTurnsOf = (turns: ConversationTurn[]) =>
    turns.filter(turn => turn.speaker === 'learner').length;

export const conversationExercise = defineExercise<ConversationExerciseContent, ConversationAnswer, ConversationEvaluation>({
    type: 'conversation',
    contentSchema: conversationContentSchema,
    resultSchema: conversationEvaluationSchema,
    promptOf: content => content.instruction,
    emptyAnswer: content => ({
        turns: [{ speaker: 'partner', text: content.opening, gloss: content.openingGloss }],
        draft: '',
        finished: false,
    }),
    isAnswerReady: answer => answer.finished,
    step: {
        label: 'SEND',
        isReady: answer => !answer.finished && answer.draft.trim().length > 0,
        run: async (answer, content, exercise) => {
            const text = answer.draft.trim().slice(0, conversationLimits.maxTurnChars);
            const sent: ConversationTurn[] = [...answer.turns, { speaker: 'learner', text }];
            const reply = await requestPartnerReply(exercise, content, sent);

            const marked = sent.map((turn, index) =>
                index === sent.length - 1 ? { ...turn, hasMistake: reply.learnerHasMistake } : turn,
            );

            return {
                turns: [...marked, { speaker: 'partner', text: reply.reply, gloss: reply.replyGloss }],
                draft: '',
                finished: reply.finished || learnerTurnsOf(sent) >= conversationLimits.maxLearnerTurns,
            };
        },
    },
    evaluationPayload: content => ({
        scenario: content.scenario,
        goal: content.goal,
        partner: content.partner,
    }),
    answerPayload: answer => ({
        type: 'conversation',
        turns: answer.turns.map(({ speaker, text }) => ({ speaker, text })),
    }),
    toEvaluation: result => ({
        score: result.score,
        feedback: result.feedback,
        competencyEvaluations: result.competencyEvaluations,
        // Ranges are per turn, so they are not meaningful for the whole conversation.
        detectedErrors: result.turns.flatMap(turn => turn.errors.map(error => ({
            id: error.id,
            errorType: error.errorType,
            competencyId: error.competencyId ?? undefined,
            category: error.category,
            learnerForm: error.learnerForm,
            correctedForm: error.correctedForm,
            explanation: error.explanation,
        }))),
    }),
    View: ({ content, answer, onChange, onSubmit, onFocusChange, editable }) => (
        <ConversationExercise
            content={content}
            turns={answer.turns}
            draft={answer.draft}
            finished={answer.finished}
            waiting={!editable}
            onDraftChange={draft => onChange({ ...answer, draft })}
            onSend={draft => onSubmit({ ...answer, draft })}
            onFocusChange={onFocusChange}
        />
    ),
    Review: ({ answer, result, meters }) => {
        const toMark = (error: ConversationEvaluation['turns'][number]['errors'][number]): ReviewMark => ({
            learnerForm: error.learnerForm,
            correctedForm: error.correctedForm,
            explanation: error.explanation,
            label: categoryLabel(error.category),
            range: error.range,
        });

        let learnerIndex = -1;
        const turns: ReviewTurn[] = [];
        answer.turns.forEach((turn, index) => {
            if (turn.speaker !== 'learner') return;
            learnerIndex += 1;
            const marked = result.turns.find(item => item.learnerTurn === learnerIndex);
            const previous = answer.turns[index - 1];
            turns.push({
                context: previous?.speaker === 'partner' ? previous.text : undefined,
                learnerText: turn.text,
                marks: marked ? marked.errors.map(toMark) : [],
                corrected: marked?.correctedText,
            });
        });

        return (
            <ReviewExercise
                turns={turns}
                score={result.score}
                marks={turns.flatMap(turn => turn.marks)}
                meters={meters}
                feedback={result.goalAchieved ? result.feedback : `Goal not reached yet. ${result.feedback}`}
            />
        );
    },
});
