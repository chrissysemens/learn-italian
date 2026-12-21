import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
    Animated,
    Keyboard,
    StyleSheet,
    Text,
} from 'react-native';

import { Learner, Exercise } from '../../domain';
import { getCompetencies, getTopics } from '../../curriculum/curriculum';
import { FsCompetencyProgressRepo } from '../../data/firestore/fs-comptency-progress-repo';
import { FsLearnerErrorRepo } from '../../data/firestore/fs-learner-error-repo';
import { buildCompetencyCandidates } from '../../services/learning/build-competency-candiates';
import { selectCompetency } from '../../services/learning/select-competency';
import { buildDifficultyCandidates } from '../../services/learning/build-difficulty-candidates';
import { selectDifficulty } from '../../services/learning/select-difficulty';
import { selectTopic } from '../../services/learning/select-topic';
import { learningService } from '../../services/learning/learning-service-instance';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';
import { CompleteExercise } from '../../components/exercises/complete';
import { InstrumentShell } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { Loading } from '../../components/loading';
import { FirebaseExerciseEvaluator } from '../../services/exercise/firebase-exercise-evaluator';
import type {
    CompleteEvaluation,
} from '@percoso/shared';
import { CompleteAnswer } from '../../components/exercises/complete-answer';
import { TranslateExercise } from '../../components/exercises/translate';
import { MixerScreen } from '../mixer/mixer';
import type { CompetencyProgress } from '../../domain';


interface Props {
    learner: Learner;
}

const progressRepo = new FsCompetencyProgressRepo();
const errorRepo = new FsLearnerErrorRepo();

export const HomeScreen = ({ learner }: Props) => {
    const [exercise, setExercise] = useState<Exercise | null>(null);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [answers, setAnswers] =
        useState<Record<string, string>>({});
    const generationInProgress = useRef(false);
    const [submitting, setSubmitting] = useState(false);
    const submissionInProgress = useRef(false);
    const exerciseOpacity = useRef(new Animated.Value(1)).current;
    const [transitioning, setTransitioning] = useState(false);
    const [exerciseRevision, setExerciseRevision] = useState(0);
    const [evaluation, setEvaluation] =
        useState<CompleteEvaluation | null>(null);
    const [translationAnswer, setTranslationAnswer] =
        useState<string>('');
    const [focused, setFocused] = useState(false);
    const [showMixer, setShowMixer] = useState(false);
    const [mixerProgress, setMixerProgress] =
        useState<CompetencyProgress[]>([]);

    useLayoutEffect(() => {
        exerciseOpacity.setValue(1);
    }, [exerciseRevision, exerciseOpacity]);

    const generateExercise = useCallback(async () => {
        if (generationInProgress.current) {
            return;
        }

        generationInProgress.current = true;
        setGenerating(true);
        setError(null);

        try {
            const competencies = getCompetencies(learner.currentLevel);
            const topics = getTopics(learner.currentLevel);

            const [progress, learnerErrors] = await Promise.all([
                progressRepo.getByLearner(learner.id),
                errorRepo.getByLearner(learner.id),
            ]);

            const candidates = buildCompetencyCandidates(
                competencies,
                progress,
                learnerErrors,
            );

            const competencyId = selectCompetency(candidates);
            const competency = competencies.find(
                item => item.id === competencyId,
            );

            if (!competency || topics.length === 0) {
                throw new Error('No curriculum available.');
            }

            const selectedProgress = progress.find(
                item => item.competencyId === competencyId,
            );

            const difficulty = selectDifficulty(
                buildDifficultyCandidates(selectedProgress),
            );

            const generated = await learningService.generateExercise(
                learner.currentLevel,
                'translate_en_it',
                difficulty,
                {
                    competencies: [competency],
                    topic: selectTopic(topics),
                },
            );

            setAnswers({});
            setTranslationAnswer('');
            setEvaluation(null);
            setExerciseRevision(revision => revision + 1);
            setExercise(generated);
        } catch (err) {
            exerciseOpacity.setValue(1);
            console.error('Exercise generation failed', err);
            setError('Unable to generate an exercise.');
        } finally {
            generationInProgress.current = false;
            setGenerating(false);
        }
    }, [learner.id, learner.currentLevel, exerciseOpacity]);

    useEffect(() => {
        void generateExercise();
    }, [generateExercise]);

    const submitAnswer = async (submittedAnswers: Record<string, string>) => {
        if (!exercise?.completeContent || evaluation || submissionInProgress.current || submitting || transitioning || generating) {
            return;
        }
        const blanks = exercise.completeContent.segments.filter(segment => segment.type !== 'text');
        if (!blanks.length || !blanks.every(blank => submittedAnswers[blank.id]?.trim())) return;

        submissionInProgress.current = true;
        setAnswers(submittedAnswers);
        setSubmitting(true);
        setError(null);
        setTransitioning(true);
        Keyboard.dismiss();

        try {
            console.log('SUBMITTING FOR EVALUATION');

            const evaluator = new FirebaseExerciseEvaluator();

            const evaluation = await evaluator.evaluate(
                exercise,
                {
                    type: 'complete',
                    values: submittedAnswers,
                },
            );

            console.log(
                'EVALUATION RESULT',
                JSON.stringify(evaluation, null, 2),
            );

            setEvaluation(evaluation);

            /*await new Promise<void>(resolve => {
                Animated.timing(exerciseOpacity, {
                    toValue: 0,
                    duration: 800,
                    useNativeDriver: true,
                }).start(() => resolve());
            });*/

        } catch (error) {
            console.error('EVALUATION FAILED', error);
            setError('Unable to evaluate your answers. Press Done to try again.');
        } finally {
            submissionInProgress.current = false;
            setSubmitting(false);
            setTransitioning(false);
        }
    };

    const nextExercise = async () => {
        if (!exercise?.completeContent || !evaluation || generationInProgress.current || transitioning) return;

        setTransitioning(true);
        Keyboard.dismiss();
        try {
            await new Promise<void>(resolve => {
                Animated.timing(exerciseOpacity, {
                    toValue: 0,
                    duration: 800,
                    useNativeDriver: true,
                }).start(() => resolve());
            });
            await generateExercise();
        } finally {
            setTransitioning(false);
        }
    };

    const openMixer = async () => {
        try {
            setMixerProgress(await progressRepo.getByLearner(learner.id));
        } catch (err) {
            console.error('Loading progress failed', err);
            setMixerProgress([]);
        }
        setShowMixer(true);
    };

    if (showMixer) {
        return (
            <MixerScreen
                level={learner.currentLevel}
                competencies={getCompetencies(learner.currentLevel)}
                progress={mixerProgress}
                onStart={() => setShowMixer(false)}
                onClose={() => setShowMixer(false)}
            />
        );
    }

    if (generating || (!exercise && !error)) {
        return <Loading text="Preparing your exercise..." />;
    }

    const blanksFilled = !!exercise?.completeContent?.segments
        .filter(segment => segment.type !== 'text')
        .every(blank => answers[blank.id]?.trim());

    const skip = async () => {
        if (generationInProgress.current || transitioning) return;
        Keyboard.dismiss();
        await generateExercise();
    };

    const keys: KeyProps[] = [];
    if (error && !exercise) {
        keys.push({ label: 'RETRY', glyph: '↺', hint: 'Try generating again', onPress: () => void generateExercise(), hot: true, disabled: generating });
    } else if (evaluation) {
        keys.push({ label: 'NEXT', glyph: '→', hint: 'Next exercise', onPress: () => void nextExercise(), hot: true, disabled: generating || transitioning });
    } else if (exercise) {
        keys.push({ label: 'SKIP', glyph: '↷', hint: 'Skip this exercise', onPress: () => void skip(), disabled: generating || transitioning });
        if (exercise.completeContent) {
            keys.push({
                label: submitting ? 'EVALUATING' : 'ENTER',
                glyph: '⏎',
                hint: 'Submit your answer',
                onPress: () => void submitAnswer(answers),
                hot: true,
                disabled: submitting || transitioning || !blanksFilled,
                span: 2,
            });
        }
    }

    return (
        <InstrumentShell
            level={learner.currentLevel}
            status={evaluation ? 'REVIEW' : undefined}
            channel={exercise?.type}
            keys={keys}
            focused={focused}
            onProgress={() => void openMixer()}
        >
            {exercise?.type === 'complete' &&
                exercise.completeContent && (
                    <Animated.View
                        key={exerciseRevision}
                        style={{ opacity: exerciseOpacity, flex: 1 }}
                        pointerEvents={transitioning ? 'none' : 'auto'}
                    >
                        {evaluation ? (
                            <CompleteAnswer
                                content={exercise.completeContent}
                                answers={answers}
                                evaluation={evaluation}
                            />
                        ) : (
                            <CompleteExercise
                                key={`${exercise.id}-${exerciseRevision}`}
                                content={exercise.completeContent}
                                onChange={setAnswers}
                                onSubmit={submitAnswer}
                            />
                        )}
                    </Animated.View>
                )}
            {exercise?.type === 'translate_en_it' &&
                exercise.translateEnItContent && (
                    // Translation evaluation is not wired to the backend yet, so Return only dismisses the keyboard.
                    <TranslateExercise
                        direction="en_it"
                        text={exercise.translateEnItContent.text}
                        value={translationAnswer}
                        onChange={setTranslationAnswer}
                        onSubmit={() => Keyboard.dismiss()}
                        onFocusChange={setFocused}
                    />
                )}
            {error && (
                <Text style={styles.error}>{error}</Text>
            )}
        </InstrumentShell>
    );
};

const styles = StyleSheet.create({
    error: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 20,
        marginTop: 16,
    },
});
