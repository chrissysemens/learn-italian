import {
    SplashScreen,
} from './src/screens/splash/splash';
import { useEffect, useState } from 'react';
import { Learner } from './src/domain';
import { HomeScreen } from './src/screens/home/home';
import { SignInScreen } from './src/screens/sign-in/sign-in';
import { loadOrCreateLearner, saveLearner } from './src/services/auth/load-learner';
import { NameScreen } from './src/screens/sign-in/name';
import { StartingLevelScreen } from './src/screens/welcome/starting-level';
import { WelcomeScreen } from './src/screens/welcome/welcome';
import { availableLevels } from './src/curriculum/curriculum';
import { signOut, subscribeToAuth } from './src/services/auth/session';
import { reportError } from './src/services/monitoring/sentry';
import { StatusBar } from 'expo-status-bar';
import { useAppFonts } from './src/theme/fonts';
import { ErrorScreen } from './src/screens/error/error';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from 'react-native-safe-area-context';
import { colours } from './src/theme/colours';

export default function App() {
    return (
        <SafeAreaProvider initialMetrics={initialWindowMetrics}>
            <StatusBar style="light" />
            <SafeAreaView style={appStyles.container}>
                <AppContent />
            </SafeAreaView>
        </SafeAreaProvider>
    );
}

const appStyles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colours.background,
    },
});

type AuthState =
    | { status: 'loading' }
    | { status: 'signed-out' }
    | { status: 'signed-in'; learner: Learner }
    | { status: 'error' };

function AppContent() {
    const [state, setState] = useState<AuthState>({ status: 'loading' });
    const [fontsLoaded] = useAppFonts();
    /** Who has just read the welcome card, and still has to choose a level. */
    const [welcomedId, setWelcomedId] = useState<string | null>(null);

    // Firebase restores the session from storage; the listener fires once with
    // the saved user (or null) and again on every sign-in / sign-out.
    useEffect(() => subscribeToAuth(user => {
        if (!user) {
            setState({ status: 'signed-out' });
            return;
        }
        setState({ status: 'loading' });
        loadOrCreateLearner(user)
            .then(learner => setState({ status: 'signed-in', learner }))
            .catch(loadError => {
                console.error('Unable to load learner:', loadError);
                reportError(loadError, { stage: 'load-learner' });
                setState({ status: 'error' });
            });
    }), []);

    if (!fontsLoaded || state.status === 'loading') {
        return <SplashScreen />;
    }

    if (state.status === 'error') {
        return <ErrorScreen />;
    }

    if (state.status === 'signed-out') {
        return <SignInScreen />;
    }

    if (!state.learner.firstName) {
        return (
            <NameScreen
                onSave={async firstName => {
                    const learner = { ...state.learner, firstName };
                    await saveLearner(learner);
                    setState({ status: 'signed-in', learner });
                }}
            />
        );
    }

    if (!state.learner.welcomedAt) {
        if (welcomedId !== state.learner.id) {
            return (
                <WelcomeScreen
                    name={state.learner.firstName}
                    keyLabel="AVANTI"
                    onDone={() => setWelcomedId(state.learner.id)}
                />
            );
        }

        return (
            <StartingLevelScreen
                levels={availableLevels}
                onDone={currentLevel => {
                    const learner = { ...state.learner, currentLevel, welcomedAt: new Date().toISOString() };
                    setState({ status: 'signed-in', learner });
                    // Don't hold the learner up: if this fails, they're welcomed and asked again next time.
                    saveLearner(learner).catch(saveError => {
                        console.error('Saving welcome state failed', saveError);
                        reportError(saveError, { stage: 'save-welcome' });
                    });
                }}
            />
        );
    }

    return (
        <HomeScreen
            // A fresh start at the new level: nothing carries over from the old one.
            key={`${state.learner.id}-${state.learner.currentLevel}`}
            learner={state.learner}
            onSignOut={() => void signOut()}
            onLevelChange={async currentLevel => {
                const learner = { ...state.learner, currentLevel };
                await saveLearner(learner);
                setState({ status: 'signed-in', learner });
            }}
        />
    );
}

/*import React, { useEffect, useState } from 'react';
import {
    Button,
    StyleSheet,
    Text,
    View,
} from 'react-native';

import { FsLearnerErrorRepo } from './src/data/firestore/fs-learner-error-repo';
import { FSLearnerRepo } from './src/data/firestore/fs-learner-repo';
import { FsCompetencyProgressRepo } from './src/data/firestore/fs-comptency-progress-repo';
import { CompetencyProgress } from './src/domain';
import { Learner } from './src/domain/learner';
import { env } from './src/config/env';
import { MockAnswerEvaluator } from './src/services/exercise/mock-answer-evaluator';
import { LearningService } from './src/services/learning/learning-service';
import { getCompetencies, getTopics } from './src/curriculum/curriculum';
import { buildCompetencyCandidates } from './src/services/learning/build-competency-candiates';
import { selectCompetency } from './src/services/learning/select-competency';
import { buildDifficultyCandidates } from './src/services/learning/build-difficulty-candidates';
import { selectDifficulty } from './src/services/learning/select-difficulty';
import { selectExerciseType } from './src/services/learning/select-exercise-type';
import { selectTopic } from './src/services/learning/select-topic';
import { LessonService } from './src/services/lesson/lesson-service';
import { MockLessonGenerator } from './src/services/lesson/mock-lesson-generator';
import { FsLessonRepo } from './src/data/firestore/fs-lesson-repo';
import { FirebaseExerciseGenerator } from './src/services/exercise/firebase-exercise-generator';
import {
    Manrope_400Regular,
    Manrope_500Medium,
    useFonts,
} from '@expo-google-fonts/manrope';




const learnerRepo = new FSLearnerRepo();
const learnerErrorRepo = new FsLearnerErrorRepo();
const competencyProgressRepo =
    new FsCompetencyProgressRepo();


const learningService = new LearningService(
    new FirebaseExerciseGenerator(),
    new MockAnswerEvaluator(),
    competencyProgressRepo,
    learnerErrorRepo,
);

export default function App() {
    const [learner, setLearner] = useState<Learner | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    const [fontsLoaded] = useFonts({
        Manrope_400Regular,
        Manrope_500Medium,
    });

    useEffect(() => {
        const loadLearner = async () => {
            try {
                if (!env.learnerId) {
                    throw new Error(
                        'EXPO_PUBLIC_LEARNER_ID is not configured.',
                    );
                }

                setLearner(
                    await learnerRepo.get(env.learnerId),
                );
            } catch (loadError) {
                setError(
                    loadError instanceof Error
                        ? loadError
                        : new Error('Unable to load learner.'),
                );
            } finally {
                setLoading(false);
            }
        };

        loadLearner();
    }, []);

    if (!fontsLoaded) {
        return null;
    }

    const runExercise = async () => {
        try {
            const competencies = getCompetencies('A1');

            const progress =
                await competencyProgressRepo.getByLearner(
                    env.learnerId,
                );

            const learnerErrors =
                await learnerErrorRepo.getByLearner(
                    env.learnerId,
                );

            const candidates = buildCompetencyCandidates(
                competencies,
                progress,
                learnerErrors,
            );

            const competencyId =
                selectCompetency(candidates);

            const competency = competencies.find(
                c => c.id === competencyId,
            );


            if (!competency) {
                throw new Error(
                    `Competency not found: ${competencyId}`,
                );
            }

            console.log('SELECTED COMPETENCY', competencyId);

            const selectedProgress = progress.find(
                item => item.competencyId === competencyId,
            );

            console.log('PROGRESS', progress);

            console.log(
                'SELECTED PROGRESS',
                selectedProgress,
            );

            const difficultyCandidates =
                buildDifficultyCandidates(selectedProgress);

            const difficulty =
                selectDifficulty(difficultyCandidates);

            console.log(
                'SELECTED DIFFICULTY',
                difficulty,
            );


            const exerciseType = selectExerciseType();

            console.log(
                'SELECTED EXERCISE TYPE',
                exerciseType,
            );

            const topics = getTopics('A1');

            const topic = selectTopic(topics);

            console.log(
                'SELECTED TOPIC',
                topic,
            );

            const exercise = await learningService.generateExercise(
                'A1',
                exerciseType,
                difficulty,
                {
                    topic,
                    competencies: competencies.filter(c => c.id === competencyId),
                },
            );

            console.log('EXERCISE', exercise);

            const skip = false;

            if (skip) {
                console.log('SKIPPED');
                return;
            }


            const lessonService = new LessonService(
                new MockLessonGenerator(),
                new FsLessonRepo());

            const lesson = await lessonService.createLesson(
                env.learnerId,
                exercise,
                [competency],
                topic,
            );

            console.log('LESSON', lesson);

            if (exercise.type === 'review') {
                return;
            }

            const assisted = false;

            console.log('ASSISTED', assisted);

            const evaluation = await learningService.evaluateAnswer(
                env.learnerId,
                exercise,
                'Cosa fai sabato?',
                assisted
            );

            if (assisted) {
                console.log('ASSISTED — skipping learner state updates');
                return evaluation;
            }

            console.log('EVALUATION', evaluation);


        } catch (error) {
            console.error('FUNCTION ERROR', error);

            if (error instanceof Error) {
                console.error('MESSAGE', error.message);
                console.error('STACK', error.stack);
            }

            console.log(
                'RAW ERROR',
                JSON.stringify(error, null, 2),
            );
        }
    };

    const progress: CompetencyProgress = {
        competencyId: 'a1-present-fare',
        mastery: 0.5,
        confidence: 0,
        attempts: 4,
    };


    return (
        <View style={styles.container}>
            {loading && <Text>Loading learner...</Text>}

            {error && (
                <Text>
                    Unable to load learner: {error.message}
                </Text>
            )}

            {!loading && !error && !learner && (
                <Text>
                    No learner found for the configured document ID.
                </Text>
            )}

            {learner && (
                <>
                    <Text>
                        Ciao {learner.firstName}! Level: {learner.currentLevel}
                    </Text>

                    <Button
                        title="Run exercise"
                        onPress={runExercise}
                    />
                </>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
    },
});
*/
