import type { ReportReason, ReportSource } from '@percoso/shared';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
    Animated,
    Keyboard,
    StyleSheet,
    Text,
} from 'react-native';

import type { CefrLevel, ExerciseType } from '../../../types';
import { Learner, Exercise, CompetencyProgress, DailyExercises, Lesson, NewLesson, EMPTY_LEVEL_PROGRESS, LevelOffer, todayKey } from '../../domain';
import { availableLevels, getCompetencies, getTopics, levelAbove, levelBelow } from '../../curriculum/curriculum';
import { FsCompetencyProgressRepo } from '../../data/firestore/fs-comptency-progress-repo';
import { FsDayRepo } from '../../data/firestore/fs-day-repo';
import { FsLevelRepo } from '../../data/firestore/fs-level-repo';
import { FsLearnerErrorRepo } from '../../data/firestore/fs-learner-error-repo';
import { buildCompetencyCandidates } from '../../services/learning/build-competency-candiates';
import { declineOffer, levelOffer, recordPractice } from '../../services/learning/level-progress';
import { selectCompetency } from '../../services/learning/select-competency';
import { buildDifficultyCandidates } from '../../services/learning/build-difficulty-candidates';
import { selectDifficulty } from '../../services/learning/select-difficulty';
import { selectExerciseType } from '../../services/learning/select-exercise-type';
import { reviewPassed } from '../../services/learning/review-outcome';
import { reviewTypesFor, selectReview } from '../../services/learning/select-review';
import { selectTopic } from '../../services/learning/select-topic';
import type { MasteryChange } from '../../services/learning/learning-service';
import { learningService } from '../../services/learning/learning-service-instance';
import { FirebaseExerciseEvaluator } from '../../services/exercise/firebase-exercise-evaluator';
import { dailyLimitReached, nothingToday } from '../../services/exercise/daily-exercises';
import { loadExercise, saveExercise } from '../../services/exercise/saved-exercise';
import { functionErrorMessage } from '../../services/exercise/function-error-message';
import { lessonService } from '../../services/lesson/lesson-service-instance';
import { sendReport } from '../../services/report/send-report';
import { reportError } from '../../services/monitoring/sentry';
import { availableExerciseTypes, getExerciseModule, onceADay } from '../../exercises/registry';
import { PastMistake } from '../../components/exercises/past-mistake';
import type { ReviewMeter } from '../../components/exercises/review';
import { InstrumentShell, TeachMe } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { SomethingWrong } from '../../components/something-wrong';
import { Loading } from '../../components/loading';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';
import { LevelOfferScreen } from '../level-offer/level-offer';
import { MenuScreen } from '../menu/menu';
import { JournalScreen } from '../journal/journal';
import { LessonScreen } from '../lesson/lesson';
import { MixerScreen } from '../mixer/mixer';
import { ReportScreen } from '../report/report';
import { dailyReadout, ScoreScreen } from '../score/score';
import { WelcomeScreen } from '../welcome/welcome';

interface Props {
    learner: Learner;
    onSignOut: () => void;
    /** Saves the new level, then restarts this screen at it. */
    onLevelChange: (level: CefrLevel) => Promise<void>;
}

const progressRepo = new FsCompetencyProgressRepo();
const errorRepo = new FsLearnerErrorRepo();
const dayRepo = new FsDayRepo();
const levelRepo = new FsLevelRepo();
const evaluator = new FirebaseExerciseEvaluator();

/**
 * The practice loop: generate → answer → evaluate → review → next.
 * Everything type-specific comes from the exercise module (src/exercises).
 */
export const HomeScreen = ({ learner, onSignOut, onLevelChange }: Props) => {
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

    const [showScore, setShowScore] = useState(false);
    /** Set when the server says today's exercises are used up. */
    const [reachedLimit, setReachedLimit] = useState<DailyExercises | null>(null);
    const [showJournal, setShowJournal] = useState(false);
    /** A move up or back to suggest at the next NEXT. */
    const [offer, setOffer] = useState<LevelOffer | null>(null);
    const [showMenu, setShowMenu] = useState(false);
    const [showOffer, setShowOffer] = useState(false);
    const [changingLevel, setChangingLevel] = useState(false);
    const [levelError, setLevelError] = useState<string | null>(null);
    const [showLesson, setShowLesson] = useState(false);
    /** The current exercise's lesson. Reopening it doesn't write a new one. */
    const [lesson, setLesson] = useState<NewLesson | Lesson | null>(null);
    const [lessonError, setLessonError] = useState<string | null>(null);
    /** What a "Something wrong?" report is about, while its screen is open. */
    const [reporting, setReporting] = useState<{ source: ReportSource; context: Record<string, unknown> } | null>(null);
    /** The learner has read a lesson for this exercise, so the attempt doesn't move the bars. */
    const [assisted, setAssisted] = useState(false);

    /** Id of the exercise a lesson is being written for, if any. */
    const lessonInProgress = useRef<string | null>(null);
    const currentExerciseId = useRef<string | null>(null);
    const generationInProgress = useRef(false);
    const submissionInProgress = useRef(false);
    /** The day each once-a-day type was last given or refused, to stop asking for it. */
    const givenOn = useRef<Partial<Record<ExerciseType, string>>>({});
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

            // Now and then, go back to an old mistake (Ripasso).
            const review = selectReview(learnerErrors, competencies.map(item => item.id), todayKey());
            const competencyId = review?.competencyId ?? selectCompetency(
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

            const generate = (type: ExerciseType) => learningService.generateExercise(
                learner.currentLevel,
                type,
                difficulty,
                {
                    competencies: [competency],
                    topic: selectTopic(topics),
                    ...(review ? {
                        review: {
                            competencyId: review.competencyId,
                            errorType: review.errorType,
                            learnerForm: review.learnerForm,
                            correctedForm: review.correctedForm,
                            explanation: review.explanation,
                        },
                    } : {}),
                },
            );

            const available = (): ExerciseType[] => availableExerciseTypes
                .filter(item => givenOn.current[item] !== todayKey());

            let type = selectExerciseType(review ? reviewTypesFor(review) : available());
            let generated: Exercise | null = null;
            while (!generated) {
                try {
                    generated = await generate(type);
                } catch (err) {
                    // Some types come at most once a day. If this one isn't available, pick another.
                    if (!onceADay.includes(type) || dailyLimitReached(err)) throw err;
                    if (!nothingToday(err)) {
                        console.error('Once-a-day exercise failed', err);
                        reportError(err, { stage: type, level: learner.currentLevel });
                    }
                    givenOn.current[type] = todayKey();
                    type = selectExerciseType(available());
                }
            }
            if (onceADay.includes(type)) givenOn.current[type] = todayKey();

            const generatedModule = getExerciseModule(generated.type);
            setAnswer(generatedModule.emptyAnswer(generatedModule.contentSchema.parse(generated.content)));
            setResult(null);
            setMeters([]);
            setFocused(false);
            setLesson(null);
            setLessonError(null);
            setAssisted(false);
            setReachedLimit(null);
            setShowScore(false);
            currentExerciseId.current = generated.id;
            setExerciseRevision(revision => revision + 1);
            setExercise(generated);
        } catch (err) {
            exerciseOpacity.setValue(1);
            const reached = dailyLimitReached(err);
            if (reached) {
                setReachedLimit(reached);
                setShowScore(true);
                return;
            }
            // Leave the score screen, if open, so the error and RETRY are visible.
            setReachedLimit(null);
            setShowScore(false);
            console.error('Exercise generation failed', err);
            reportError(err, { stage: 'generate', level: learner.currentLevel });
            setError(functionErrorMessage(err, 'generate'));
        } finally {
            generationInProgress.current = false;
            setGenerating(false);
        }
    }, [learner.id, learner.currentLevel, exerciseOpacity]);

    // Pick up the unfinished exercise from last time, or start a new one.
    useEffect(() => {
        let active = true;
        void loadExercise(learner.id, learner.currentLevel).then(saved => {
            if (!active) return;
            if (!saved) {
                void generateExercise();
                return;
            }
            currentExerciseId.current = saved.exercise.id;
            setAnswer(saved.answer);
            setResult(saved.result);
            setMeters(saved.meters);
            setLesson(saved.lesson);
            setAssisted(saved.assisted);
            setExerciseRevision(revision => revision + 1);
            setExercise(saved.exercise);
        });
        return () => { active = false; };
    }, [learner.id, learner.currentLevel, generateExercise]);

    useEffect(() => {
        if (!exercise) return;
        saveExercise(learner.id, { exercise, answer, result, meters, lesson, assisted }).catch(err => {
            console.error('Saving exercise failed', err);
            reportError(err, { stage: 'save-exercise', type: exercise.type });
        });
    }, [learner.id, exercise, answer, result, meters, lesson, assisted]);

    // Assisted from the moment a lesson is actually on screen.
    useEffect(() => {
        if (showLesson && lesson) setAssisted(true);
    }, [showLesson, lesson]);

    const openLesson = async () => {
        if (!exercise) return;
        Keyboard.dismiss();
        setFocused(false);
        setShowLesson(true);
        if (lesson || lessonInProgress.current === exercise.id) return;

        lessonInProgress.current = exercise.id;
        setLessonError(null);
        // The learner may move on while the lesson is being written.
        const isCurrent = () => currentExerciseId.current === exercise.id;

        try {
            const written = await lessonService.generate(
                exercise,
                getCompetencies(exercise.level).filter(item => exercise.competencyIds.includes(item.id)),
            );
            if (isCurrent()) setLesson(written);

            try {
                const saved = await lessonService.save(learner.id, written);
                if (isCurrent()) setLesson(saved);
            } catch (err) {
                console.error('Saving lesson failed', err);
                reportError(err, { stage: 'save-lesson', type: exercise.type });
            }
        } catch (err) {
            console.error('Lesson failed', err);
            reportError(err, { stage: 'teach', type: exercise.type });
            if (isCurrent()) setLessonError(functionErrorMessage(err, 'teach'));
        } finally {
            if (lessonInProgress.current === exercise.id) lessonInProgress.current = null;
        }
    };

    /**
     * Applies an evaluation to the learner model (mastery, learner errors) and
     * returns what changed. A failure here never blocks the review.
     */
    const recordProgress = async (evaluated: Exercise, evaluation: unknown): Promise<MasteryChange[]> => {
        try {
            const changes = await learningService.recordEvaluation(
                learner.id,
                evaluated,
                getExerciseModule(evaluated.type).toEvaluation(evaluation),
            );
            return changes;
        } catch (err) {
            console.error('Recording progress failed', err);
            reportError(err, { stage: 'record-progress', type: evaluated.type });
            return [];
        }
    };

    const toMeter = (change: MasteryChange): ReviewMeter => ({
        label: getCompetencies(learner.currentLevel).find(item => item.id === change.competencyId)?.name
            ?? change.competencyId,
        mastery: change.after,
        delta: change.after - change.before,
    });

    /** Counts today towards moving up or back a level. A failure here never blocks the review. */
    const recordLevel = async () => {
        const level = learner.currentLevel;
        try {
            const [previous, progress] = await Promise.all([
                levelRepo.get(learner.id, level),
                progressRepo.getByLearner(learner.id),
            ]);
            const updated = recordPractice(previous, todayKey(), getCompetencies(level).map(item => item.id), progress);
            await levelRepo.save(learner.id, level, updated);
            setOffer(levelOffer(updated, todayKey(), {
                canMoveUp: levelAbove(level) !== null,
                canMoveBack: levelBelow(level) !== null,
            }));
        } catch (err) {
            console.error('Recording level failed', err);
            reportError(err, { stage: 'record-level' });
        }
    };

    const moveTo = async (level: CefrLevel) => {
        if (changingLevel) return;
        setChangingLevel(true);
        setLevelError(null);
        try {
            // Days counted on an earlier visit don't carry over.
            await levelRepo.save(learner.id, level, EMPTY_LEVEL_PROGRESS);
            // Replaces this screen, so there's nothing to reset.
            await onLevelChange(level);
        } catch (err) {
            console.error('Changing level failed', err);
            reportError(err, { stage: 'change-level' });
            setChangingLevel(false);
            setLevelError("Couldn't change level. Check your connection and try again.");
        }
    };

    const declineLevelOffer = () => {
        const level = learner.currentLevel;
        setOffer(null);
        setShowOffer(false);
        setLevelError(null);
        levelRepo.get(learner.id, level)
            .then(current => levelRepo.save(learner.id, level, declineOffer(current, todayKey())))
            .catch(err => {
                console.error('Saving level answer failed', err);
                reportError(err, { stage: 'decline-level' });
            });
    };

    /** Adds this attempt to today's score. A failure here never blocks the review. */
    const recordDay = async (changes: MasteryChange[]) => {
        try {
            await dayRepo.record(learner.id, todayKey(), changes);
        } catch (err) {
            console.error('Recording day failed', err);
            reportError(err, { stage: 'record-day' });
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
            // After a lesson, the learner gets feedback but the bars stay put (docs/progression.md).
            const changes = assisted ? [] : await recordProgress(exercise, evaluation);
            setMeters(changes.map(toMeter));
            void recordDay(changes);
            void recordLevel();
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

    const daily = reachedLimit ?? exercise?.daily ?? null;
    const finishedToday = daily !== null && daily.day === todayKey() && daily.used >= daily.limit;

    const nextExercise = async () => {
        if (!exercise || result === null || generationInProgress.current || transitioning) return;
        if (offer) {
            setShowOffer(true);
            return;
        }
        if (finishedToday) {
            setShowScore(true);
            return;
        }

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
        if (finishedToday) {
            setShowScore(true);
            return;
        }
        await generateExercise();
    };

    const report = async (reason: ReportReason, note: string) => {
        if (!exercise || !reporting) return;
        try {
            await sendReport({ ...reporting, reason, note, exercise });
        } catch (err) {
            console.error('Sending report failed', err);
            reportError(err, { stage: 'report-mistake', type: exercise.type });
            throw err;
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

    const offeredLevel = offer === 'up' ? levelAbove(learner.currentLevel) : levelBelow(learner.currentLevel);
    if (showOffer && offer && offeredLevel) {
        return (
            <LevelOfferScreen
                name={learner.firstName}
                offer={offer}
                from={learner.currentLevel}
                to={offeredLevel}
                busy={changingLevel}
                error={levelError}
                onAccept={() => void moveTo(offeredLevel)}
                onDecline={declineLevelOffer}
            />
        );
    }

    if (changingLevel) {
        return <Loading text="Changing level..." />;
    }

    // Before the menu, so closing it goes back there.
    if (showWelcome) {
        return (
            <WelcomeScreen
                name={learner.firstName}
                keyLabel="BACK"
                onDone={() => setShowWelcome(false)}
            />
        );
    }

    if (showMenu) {
        return (
            <MenuScreen
                email={learner.email}
                level={learner.currentLevel}
                levels={availableLevels}
                error={levelError}
                onChangeLevel={level => void moveTo(level)}
                onAbout={() => setShowWelcome(true)}
                onSignOut={onSignOut}
                onClose={() => {
                    setLevelError(null);
                    setShowMenu(false);
                }}
            />
        );
    }

    if (showMixer) {
        return (
            <MixerScreen
                level={learner.currentLevel}
                competencies={getCompetencies(learner.currentLevel)}
                progress={mixerProgress}
                onClose={() => setShowMixer(false)}
            />
        );
    }

    if (showJournal) {
        return <JournalScreen learnerId={learner.id} onClose={() => setShowJournal(false)} />;
    }

    // Before the lesson, so closing it goes back there.
    if (reporting && exercise) {
        return (
            <ReportScreen
                level={learner.currentLevel}
                source={reporting.source}
                onSend={report}
                onClose={() => setReporting(null)}
            />
        );
    }

    if (showLesson && exercise) {
        return (
            <LessonScreen
                level={learner.currentLevel}
                lesson={lesson?.content ?? null}
                sequence={lesson && 'sequence' in lesson ? lesson.sequence : undefined}
                error={lessonError}
                onRetry={() => void openLesson()}
                onBack={() => setShowLesson(false)}
                onReport={() => setReporting({ source: 'lesson', context: { lesson: lesson?.content } })}
            />
        );
    }

    if (!generating && (showScore || (reachedLimit && !exercise))) {
        return (
            <ScoreScreen
                learnerId={learner.id}
                // Every level, in case the learner changed level today.
                competencies={availableLevels.flatMap(getCompetencies)}
                daily={daily}
                finished={finishedToday}
                onClose={exercise ? () => setShowScore(false) : undefined}
                // Never offered mid-exercise, because it would replace it.
                onCheckAgain={!exercise || (finishedToday && result !== null)
                    ? () => void generateExercise()
                    : undefined}
            />
        );
    }

    if (generating || (!exercise && !error)) {
        return <Loading text="Preparing your exercise..." />;
    }

    const content = exercise && module ? module.contentSchema.parse(exercise.content) : null;
    const reviewing = result !== null;

    const shell = {
        level: learner.currentLevel,
        status: daily ? dailyReadout(daily) : reviewing ? 'REVIEW' : undefined,
        onStatus: daily ? () => setShowScore(true) : undefined,
        onProgress: () => void openMixer(),
        onJournal: () => setShowJournal(true),
        onMenu: () => setShowMenu(true),
    };

    if (module?.Screen && content !== null) {
        return (
            <module.Screen
                key={exerciseRevision}
                content={content}
                answer={answer}
                onChange={(next: unknown) => {
                    setAnswer(next);
                    if (result === null && module.isAnswerReady(next, content)) {
                        setResult(true);
                        void recordDay([]);
                    }
                }}
                onSkip={() => void skip()}
                onNext={() => void nextExercise()}
                onReport={context => setReporting({ source: 'word_search', context: { answer, ...context } })}
                busy={generating || transitioning}
                error={error}
                shell={shell}
            />
        );
    }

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
            {...shell}
            // A Ripasso is only revealed afterwards, so it's a fair test.
            channel={reviewing && exercise?.review ? 'review' : exercise?.type}
            keys={keys}
            focused={focused}
        >
            {exercise && module && content !== null && (
                <Animated.View
                    key={exerciseRevision}
                    style={{ opacity: exerciseOpacity }}
                    pointerEvents={transitioning ? 'none' : 'auto'}
                >
                    {!reviewing && (
                        <TeachMe onPress={() => void openLesson()} disabled={submitting || transitioning} />
                    )}
                    {reviewing ? (
                        <>
                            {exercise.review && (
                                <PastMistake
                                    target={exercise.review}
                                    passed={assisted ? null : reviewPassed(module.toEvaluation(result), exercise.review)}
                                />
                            )}
                            <module.Review content={content} answer={answer} result={result} meters={meters} />
                            <SomethingWrong
                                onPress={() => setReporting({ source: 'review', context: { answer, evaluation: result, assisted } })}
                                aiNotice
                            />
                        </>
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
