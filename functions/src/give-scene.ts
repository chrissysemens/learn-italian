import type { DescribeExerciseContent, Scene } from '@percoso/shared';
import { FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

import { adminDb } from './admin';
import { releaseExercise, takeExercise, type DailyExercises } from './usage/daily-exercises';
import { todayKey } from './usage/daily-limit';

type Question = Omit<DescribeExerciseContent, 'scene'>;

/** Every picture works with every question, so a repeat can ask something new. */
const LEVELS: Record<string, { scenes: Scene[]; questions: Question[] }> = {
    A1: {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        scenes: require('@percoso/shared/dist/scenes/A1.json'),
        questions: [
            {
                question: 'Che cosa vedi?',
                instruction: 'Write one or two sentences about what you can see.',
                competencyIds: ['a1-existence-location', 'a1-indefinite-articles', 'a1-noun-gender', 'a1-noun-number'],
            },
            {
                question: 'Che cosa succede?',
                instruction: "Write one or two sentences about what's happening.",
                competencyIds: ['a1-present-are', 'a1-present-ere', 'a1-present-ire', 'a1-definite-articles'],
            },
            {
                question: 'Dove sono le persone e le cose?',
                instruction: 'Write one or two sentences about where the people and things are.',
                competencyIds: ['a1-prepositions-place', 'a1-present-essere', 'a1-definite-articles'],
            },
        ],
    },
};

/** The app gives a different exercise when it gets this. */
const unavailable = (reason: 'already-given' | 'no-pictures') =>
    new HttpsError('failed-precondition', 'No picture right now.', { reason });

interface Given {
    sceneId: string;
    level: string;
}

/**
 * The next picture: one of those seen least, so none repeats until all have
 * been seen. Its question moves on by one each time it comes back.
 */
export const pickScene = (level: string, given: Given[], random: () => number = Math.random): DescribeExerciseContent => {
    const { scenes, questions } = LEVELS[level];
    const timesSeen = (scene: Scene) => given.filter(item => item.level === level && item.sceneId === scene.id).length;
    const fewest = Math.min(...scenes.map(timesSeen));
    const candidates = scenes.filter(scene => timesSeen(scene) === fewest);
    const scene = candidates[Math.floor(random() * candidates.length)];
    return { scene, ...questions[(scenes.indexOf(scene) + fewest) % questions.length] };
};

/** A picture to describe, as one of the learner's exercises. At most one a day, even if they skip it. */
export const giveScene = async (
    uid: string,
    level: unknown,
    day = todayKey(),
): Promise<DescribeExerciseContent & { daily: DailyExercises }> => {
    if (typeof level !== 'string' || !Object.prototype.hasOwnProperty.call(LEVELS, level)) {
        throw unavailable('no-pictures');
    }
    const collection = adminDb().collection('learners').doc(uid).collection('scenes');
    const previous = await collection.get();
    if (previous.docs.some(item => item.id === day)) throw unavailable('already-given');

    const content = pickScene(level, previous.docs.map(item => item.data() as Given));
    const daily = await takeExercise(uid);
    try {
        // Fails if it already exists, so two requests at once can't both get one.
        await collection.doc(day).create({
            sceneId: content.scene.id,
            level,
            question: content.question,
            givenAt: FieldValue.serverTimestamp(),
        });
    } catch (error) {
        await releaseExercise(uid, daily);
        if ((error as { code?: unknown }).code === 6) throw unavailable('already-given');
        throw error;
    }
    return { ...content, daily };
};
