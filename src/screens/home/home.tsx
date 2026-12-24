import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    Keyboard,
    StyleSheet,
    Text,
} from 'react-native';

import { Learner, Exercise, CompetencyProgress } from '../../domain';
import { getCompetencies, getTopics } from '../../curriculum/curriculum';
import { FsCompetencyProgressRepo } from '../../data/firestore/fs-comptency-progress-repo';
import { FsLearnerErrorRepo } from '../../data/firestore/fs-learner-error-repo';
import { buildCompetencyCandidates } from '../../services/learning/build-competency-candiates';
import { selectCompetency } from '../../services/learning/select-competency';
import { buildDifficultyCandidates } from '../../services/learning/build-difficulty-candidates';
import { selectDifficulty } from '../../services/learning/select-difficulty';
import { selectExerciseType } from '../../services/learning/select-exercise-type';
import { selectTopic } from '../../services/learning/select-topic';
import { learningService } from '../../services/learning/learning-service-instance';
import { FirebaseExerciseEvaluator } from '../../services/exercise/firebase-exercise-evaluator';
import { functionErrorMessage } from '../../services/exercise/function-error-message';
import { reportError } from '../../services/monitoring/sentry';
import { availableExerciseTypes, getExerciseModule } from '../../exercises/registry';
import type { ReviewMeter } from '../../components/exercises/review';
import { InstrumentShell } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { Loading } from '../../components/loading';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';
import { MixerScreen } from '../mixer/mixer';
import { WelcomeScreen } from '../welcome/welcome';

interface Props {
    learner: Learner;
    onSignOut: () => void;
}

const progressRepo = new FsCompetencyProgressRepo();
const errorRepo = new FsLearnerErrorRepo();
const evaluator = new FirebaseExerciseEvaluator();

/**
 * The practice loop: generate → answer → evaluate → review → next.
 * Everything type-specific comes from the exercise module (src/exercises).
 */
export const HomeScreen = ({ learner, onSignOut }: Props) => {
    const [exercise, setExercise] = useState<Exercise | null>(null);
    const [answer, setAnswer] = useState<unknown>(null);
    const [result, setResult] = useState<unknown>(null);
    const [meters, setMeters] = useState<ReviewMeter[]>([]);
    const [generating, setGenerating] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    /** A multi-turn step (e.g. waiting for the conversation partner) is running. */
    const [stepping, setStepping] = useState(false);
    const [transitioning, setTransitioning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [focused, setFocused] = useState(false);
    const [showMixer, setShowMixer] = useState(false);
    const [showWelcome, setShowWelcome] = useState(false);
    const [mixerProgress, setMixerProgress] = useState<CompetencyProgress[]>([]);
    const [exerciseRevision, setExerciseRevision] = useState(0);

    const generationInProgress = useRef(false);
    const submissionInProgress = useRef(false);
    const exerciseOpacity = useRef(new Animated.Value(1)).current;

    const module = exercise ? getExerciseModule(exercise.type) : null;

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

            const competencyId = selectCompetency(
                buildCompetencyCandidates(competencies, progress, learnerErrors),
            );
            const competency = competencies.find(item => item.id === competencyId);

            if (!competency || topics.length === 0) {
                throw new Error('No curriculum available.');
            }

            const difficulty = selectDifficulty(
                buildDifficultyCandidates(
                    progress.find(item => item.competencyId === competencyId),
                ),
            );

            const generated = await learningService.generateExercise(
                learner.currentLevel,
                selectExerciseType(availableExerciseTypes),
                difficulty,
                {
                    competencies: [competency],
                    topic: selectTopic(topics),
                },
            );

            const generatedModule = getExerciseModule(generated.type);
            setAnswer(generatedModule.emptyAnswer(generatedModule.contentSchema.parse(generated.content)));
            setResult(null);
            setMeters([]);
            setFocused(false);
            setExerciseRevision(revision => revision + 1);
            setExercise(generated);
        } catch (err) {
            exerciseOpacity.setValue(1);
            console.error('Exercise generation failed', err);
            reportError(err, { stage: 'generate', level: learner.currentLevel });
            setError(functionErrorMessage(err, 'generate'));
        } finally {
            generationInProgress.current = false;
            setGenerating(false);
        }
    }, [learner.id, learner.currentLevel, exerciseOpacity]);

    useEffect(() => {
        void generateExercise();
    }, [generateExercise]);

    /**
     * Applies an evaluation to the learner model (mastery, learner errors) and
     * returns meters for the review. A failure here never blocks the review.
     */
    const recordProgress = async (evaluated: Exercise, evaluation: unknown): Promise<ReviewMeter[]> => {
        try {
            const changes = await learningService.recordEvaluation(
                learner.id,
                evaluated,
                getExerciseModule(evaluated.type).toEvaluation(evaluation),
            );
            const names = new Map(
                getCompetencies(learner.currentLevel).map(item => [item.id, item.name]),
            );
            return changes.map(change => ({
                label: names.get(change.competencyId) ?? change.competencyId,
                mastery: change.after,
                delta: change.after - change.before,
            }));
        } catch (err) {
            console.error('Recording progress failed', err);
            reportError(err, { stage: 'record-progress', type: evaluated.type });
            return [];
        }
    };

    /** Runs a multi-turn step, e.g. sends a conversation line and waits for the reply. */
    const runStep = async (current: unknown) => {
        if (!exercise || !module?.step || result !== null || submissionInProgress.current || transitioning || generating) {
            return;
        }
        const content = module.contentSchema.parse(exercise.content);
        if (!module.step.isReady(current, content)) return;

        submissionInProgress.current = true;
        setAnswer(current);
        setStepping(true);
        setError(null);

        try {
            setAnswer(await module.step.run(current, content, exercise));
        } catch (err) {
            console.error('STEP FAILED', err);
            reportError(err, { stage: 'step', type: exercise.type });
            setError(functionErrorMessage(err, 'converse'));
        } finally {
            submissionInProgress.current = false;
            setStepping(false);
        }
    };

    /** ENTER / Return: evaluate when the answer is complete, otherwise run the type's step (if any). */
    const enter = (value: unknown) => {
        if (!exercise || !module) return;
        const content = module.contentSchema.parse(exercise.content);
        if (module.isAnswerReady(value, content)) {
            void submit(value);
        } else if (module.step) {
            void runStep(value);
        }
    };

    const submit = async (submitted: unknown) => {
        if (!exercise || !module || result !== null || submissionInProgress.current || submitting || transitioning || generating) {
            return;
        }
        const content = module.contentSchema.parse(exercise.content);
        if (!module.isAnswerReady(submitted, content)) return;

        submissionInProgress.current = true;
        setAnswer(submitted);
        setSubmitting(true);
        setError(null);
        setFocused(false);
        Keyboard.dismiss();

        try {
            const evaluation = await evaluator.evaluate(module, exercise, submitted);
            setMeters(await recordProgress(exercise, evaluation));
            setResult(evaluation);
        } catch (err) {
            console.error('EVALUATION FAILED', err);
            reportError(err, { stage: 'evaluate', type: exercise.type });
            setError(functionErrorMessage(err, 'evaluate'));
        } finally {
            submissionInProgress.current = false;
            setSubmitting(false);
        }
    };

    const nextExercise = async () => {
        if (!exercise || result === null || generationInProgress.current || transitioning) return;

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

    const skip = async () => {
        if (generationInProgress.current || transitioning) return;
        Keyboard.dismiss();
        await generateExercise();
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

    if (showWelcome) {
        return (
            <WelcomeScreen
                name={learner.firstName}
                keyLabel="BACK"
                onDone={() => setShowWelcome(false)}
            />
        );
    }

    if (generating || (!exercise && !error)) {
        return <Loading text="Preparing your exercise..." />;
    }

    const content = exercise && module ? module.contentSchema.parse(exercise.content) : null;
    const reviewing = result !== null;

    const keys: KeyProps[] = [];
    if (error && !exercise) {
        keys.push({ label: 'RETRY', glyph: '↺', hint: 'Try generating again', onPress: () => void generateExercise(), hot: true, busy: generating });
    } else if (reviewing) {
        keys.push({ label: 'NEXT', glyph: '→', hint: 'Next exercise', onPress: () => void nextExercise(), hot: true, busy: generating || transitioning });
    } else if (module && content !== null) {
        keys.push({ label: 'SKIP', glyph: '↷', hint: 'Skip this exercise', onPress: () => void skip(), disabled: generating || transitioning || submitting || stepping });
        const ready = module.isAnswerReady(answer, content);
        if (module.step && !ready) {
            keys.push({
                label: stepping ? 'WAITING' : module.step.label,
                glyph: '⏎',
                hint: 'Send',
                onPress: () => void runStep(answer),
                hot: true,
                busy: stepping,
                disabled: transitioning || !module.step.isReady(answer, content),
                span: 2,
            });
        } else {
            keys.push({
                label: submitting ? 'EVALUATING' : 'ENTER',
                glyph: '⏎',
                hint: 'Submit your answer',
                onPress: () => void submit(answer),
                hot: true,
                busy: submitting,
                disabled: transitioning || !ready,
                span: 2,
            });
        }
    }

    return (
        <InstrumentShell
            level={learner.currentLevel}
            status={reviewing ? 'REVIEW' : undefined}
            channel={exercise?.type}
            keys={keys}
            focused={focused}
            onProgress={() => void openMixer()}
            onMenu={() => Alert.alert(
                'Menu',
                learner.email || undefined,
                [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'About Percoso', onPress: () => setShowWelcome(true) },
                    { text: 'Sign out', style: 'destructive', onPress: onSignOut },
                ],
            )}
        >
            {exercise && module && content !== null && (
                <Animated.View
                    key={exerciseRevision}
                    style={{ opacity: exerciseOpacity }}
                    pointerEvents={transitioning ? 'none' : 'auto'}
                >
                    {reviewing ? (
                        <module.Review content={content} answer={answer} result={result} meters={meters} />
                    ) : (
                        <module.View
                            key={exercise.id}
                            content={content}
                            answer={answer}
                            onChange={setAnswer}
                            onSubmit={enter}
                            onFocusChange={setFocused}
                            editable={!submitting && !stepping}
                        />
                    )}
                </Animated.View>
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
