import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { buildWordSearch, pickWords, WORDS_PER_PUZZLE } from '@percoso/shared';

import type { ExerciseType } from '../../../types';
import a1Words from '../../curriculum/A1/words.json';
import { emptyWordSearchProgress } from '../../exercises/word-search';
import { getCompetencies } from '../../curriculum/curriculum';
import {
    sampleDescribe,
    sampleProgress,
    sampleRespond,
    sampleReview,
    sampleTranslateEnIt,
    sampleTranslateItEn,
} from '../../data/mock/ui-samples';
import { DescribeExercise } from '../../components/exercises/describe';
import { RespondExercise } from '../../components/exercises/respond';
import { ReviewExercise } from '../../components/exercises/review';
import { TranslateExercise } from '../../components/exercises/translate';
import { InstrumentShell } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { colours } from '../../theme/colours';
import { useAppFonts } from '../../theme/fonts';
import { MixerScreen } from '../mixer/mixer';
import { ReportScreen } from '../report/report';
import { WordSearchScreen } from '../word-search/word-search';

const PAGES: { channel: ExerciseType | 'mixer' | 'report' }[] = [
    { channel: 'word_search' },
    { channel: 'translate_en_it' },
    { channel: 'translate_it_en' },
    { channel: 'respond' },
    { channel: 'describe' },
    { channel: 'review' },
    { channel: 'report' },
    { channel: 'mixer' },
];

const REVIEW_PAGE = PAGES.findIndex(page => page.channel === 'review');

const newPuzzle = () => buildWordSearch(pickWords(a1Words, WORDS_PER_PUZZLE));

/**
 * UI gallery: every exercise component with sample content, no Firebase needed.
 * Enable with EXPO_PUBLIC_UI_GALLERY=true (see index.ts).
 * Opens on the word search; SKIP / ENTER / NEXT step through the pages. The meter icon opens the mixer and the menu returns to the start.
 */
export const GalleryApp = () => {
    const [fontsLoaded] = useAppFonts();

    return (
        <SafeAreaProvider initialMetrics={initialWindowMetrics}>
            <StatusBar style="light" />
            <SafeAreaView style={styles.container}>
                {fontsLoaded && <Gallery />}
            </SafeAreaView>
        </SafeAreaProvider>
    );
};

const Gallery = () => {
    const [page, setPage] = useState(0);
    const [value, setValue] = useState('');
    const [focused, setFocused] = useState(false);
    const [picture, setPicture] = useState(0);
    const [puzzle, setPuzzle] = useState(newPuzzle);
    const [progress, setProgress] = useState(emptyWordSearchProgress);

    const go = (next: number) => {
        setValue('');
        setFocused(false);
        setPage((next + PAGES.length) % PAGES.length);
    };

    const { channel } = PAGES[page];
    const status = `${String(page + 1).padStart(2, '0')} / ${String(PAGES.length).padStart(2, '0')}`;

    if (channel === 'word_search') {
        // A fresh grid next time round.
        const leave = () => {
            setPuzzle(newPuzzle());
            setProgress(emptyWordSearchProgress);
            go(page + 1);
        };
        return (
            <WordSearchScreen
                content={puzzle}
                answer={progress}
                onChange={setProgress}
                onSkip={leave}
                onNext={leave}
                onReport={() => go(PAGES.findIndex(item => item.channel === 'report'))}
                busy={false}
                error={null}
                shell={{ level: 'A1', status }}
            />
        );
    }

    if (channel === 'report') {
        return <ReportScreen level="A1" source="review" onSend={async () => {}} onClose={() => go(page + 1)} />;
    }

    if (channel === 'mixer') {
        return (
            <MixerScreen
                level="A1"
                competencies={getCompetencies('A1')}
                progress={sampleProgress}
                onClose={() => go(page - 1)}
            />
        );
    }

    const keys: KeyProps[] = channel === 'review'
        ? [
            { label: 'AGAIN', glyph: '↺', hint: 'Try this one again', onPress: () => go(page - 1) },
            { label: 'NEXT', glyph: '→', hint: 'Next exercise', onPress: () => go(page + 1), hot: true, span: 2 },
        ]
        : [
            channel === 'describe'
                ? { label: 'PICTURE', glyph: '↻', hint: 'Next picture', onPress: () => setPicture((picture + 1) % sampleDescribe.length) }
                : { label: 'LEARN', glyph: '?', hint: 'Explain the grammar', onPress: () => {} },
            { label: 'SKIP', glyph: '↷', hint: 'Skip this exercise', onPress: () => go(page + 1) },
            { label: 'ENTER', glyph: '⏎', hint: 'Submit your answer', onPress: () => go(REVIEW_PAGE), hot: true },
        ];

    const field = {
        value,
        onChange: setValue,
        onSubmit: () => go(REVIEW_PAGE),
        onFocusChange: setFocused,
    };

    return (
        <InstrumentShell
            level="A1"
            status={channel === 'review' ? 'REVIEW' : channel === 'describe' ? sampleDescribe[picture].scene.id : status}
            channel={channel}
            keys={keys}
            focused={focused}
            onProgress={() => go(PAGES.length - 1)}
            onMenu={() => go(0)}
        >
            {channel === 'translate_en_it' && (
                <TranslateExercise direction="en_it" text={sampleTranslateEnIt.text} {...field} />
            )}
            {channel === 'translate_it_en' && (
                <TranslateExercise direction="it_en" text={sampleTranslateItEn.text} {...field} />
            )}
            {channel === 'respond' && <RespondExercise content={sampleRespond} {...field} />}
            {channel === 'describe' && <DescribeExercise content={sampleDescribe[picture]} {...field} />}
            {channel === 'review' && <ReviewExercise {...sampleReview} />}
        </InstrumentShell>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colours.background,
    },
});
