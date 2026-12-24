import type { DescribeContent } from '../../components/exercises/describe';
import type { RespondContent } from '../../components/exercises/respond';
import type { ReviewMark, ReviewMeter } from '../../components/exercises/review';
import type { WordSearchWord } from '../../domain/word-search';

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

export const sampleDescribe: DescribeContent = {
    instruction: 'Descrivi la scena.',
    scene: 'A café table with an espresso cup and a bottle; a waiter stands to the right.',
    targets: ["c'è / ci sono", 'il cameriere', 'la tazzina'],
    requirement: '≥ 2 frasi',
};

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

/** A1 words for the word search. The gallery picks five at random each time. */
export const sampleWords: WordSearchWord[] = [
    { italian: 'casa', meanings: ['house', 'home'] },
    { italian: 'libro', meanings: ['book'] },
    { italian: 'acqua', meanings: ['water'] },
    { italian: 'pane', meanings: ['bread'] },
    { italian: 'caffè', meanings: ['coffee', 'café', 'coffee shop'] },
    { italian: 'scuola', meanings: ['school'] },
    { italian: 'treno', meanings: ['train'] },
    { italian: 'amico', meanings: ['friend'] },
    { italian: 'latte', meanings: ['milk'] },
    { italian: 'mela', meanings: ['apple'] },
    { italian: 'giorno', meanings: ['day'] },
    { italian: 'strada', meanings: ['street', 'road'] },
    { italian: 'chiave', meanings: ['key'] },
    { italian: 'fratello', meanings: ['brother'] },
    { italian: 'sorella', meanings: ['sister'] },
    { italian: 'finestra', meanings: ['window'] },
    { italian: 'città', meanings: ['city', 'town'] },
    { italian: 'mercato', meanings: ['market'] },
    { italian: 'mangiare', meanings: ['to eat', 'eating'] },
    { italian: 'parlare', meanings: ['to speak', 'to talk', 'speaking', 'talking'] },
    { italian: 'dormire', meanings: ['to sleep', 'sleeping'] },
    { italian: 'bello', meanings: ['beautiful', 'lovely', 'nice', 'handsome'] },
    { italian: 'grande', meanings: ['big', 'large', 'great'] },
    { italian: 'oggi', meanings: ['today'] },
    { italian: 'domani', meanings: ['tomorrow'] },
    { italian: 'sempre', meanings: ['always'] },
];
