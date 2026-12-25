import type { DescribeExerciseContent } from '@percoso/shared';

import a1Scenes from '../../curriculum/A1/scenes.json';
import type { RespondContent } from '../../components/exercises/respond';
import type { ReviewMark, ReviewMeter } from '../../components/exercises/review';

/** Sample content for the UI gallery (EXPO_PUBLIC_UI_GALLERY=true). Not used by the live app. */

export const sampleTranslateEnIt = {
    // Deliberately long: the worst case seen on device.
    text: "I'm looking for a room in Rome. I have a contact: a student. He has a phone number and an email address. There is a small hotel near the station; a room costs 80 euros a night.",
};

export const sampleTranslateItEn = {
    text: "Sono felice: ho perso il portafoglio ma l'ho ritrovato.",
};

export const sampleRespond: RespondContent = {
    question: 'Che cosa hai fatto ieri sera?',
    gloss: 'What did you do last night?',
    instruction: 'rispondi con una frase completa',
    starter: 'Ieri sera ho…',
};

export const sampleDescribe: DescribeExerciseContent[] = a1Scenes.map(scene => ({
    scene,
    question: 'Che cosa vedi?',
    instruction: 'Write one or two sentences about what you can see.',
    competencyIds: ['a1-existence-location'],
}));

export const sampleReview: {
    source: string;
    learnerText: string;
    score: number;
    marks: ReviewMark[];
    meters: ReviewMeter[];
} = {
    source: 'Today I go to the park with the dog.',
    learnerText: 'Oggi vado al parcco con cane.',
    score: 0.4,
    marks: [
        {
            learnerForm: 'parcco',
            correctedForm: 'parco',
            label: 'Ortografia',
            explanation: 'Parco has one c.',
        },
        {
            learnerForm: 'con',
            correctedForm: 'con il',
            label: 'Articoli',
            explanation: 'After con, keep the article: con il cane, con la mamma.',
        },
    ],
    meters: [
        { label: 'Articoli', mastery: 0.35, delta: -0.05 },
        { label: 'Ortografia', mastery: 0.58, delta: -0.02 },
        { label: 'Presente', mastery: 0.7, delta: 0.05 },
    ],
};

export const sampleProgress = [
    { competencyId: 'a1-subject-pronouns', mastery: 0.82 },
    { competencyId: 'a1-noun-gender', mastery: 0.61 },
    { competencyId: 'a1-noun-number', mastery: 0.55 },
    { competencyId: 'a1-adjective-gender-agreement', mastery: 0.35 },
];
