import { isMeaningCorrect, matchSelection } from '@percoso/shared';
import type { WordSearchPuzzle } from '@percoso/shared';
import { useEffect, useState } from 'react';
import { Keyboard, StyleSheet, Text } from 'react-native';

import { Cue, InstrumentShell, Prompt } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { LetterGrid } from '../../components/word-search/letter-grid';
import { WordMeaning } from '../../components/word-search/word-meaning';
import type { MeaningStage } from '../../components/word-search/word-meaning';
import { WordSlots } from '../../components/word-search/word-slots';
import { SomethingWrong } from '../../components/something-wrong';
import type { ExerciseScreenProps } from '../../exercises/exercise-module';
import type { WordSearchProgress } from '../../exercises/word-search';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

/** Long enough to see the finished word light up before the screen changes. */
const REVEAL_MS = 550;

/** Find the hidden Italian words, then say what each one means. No timer, no score. */
export const WordSearchScreen = ({
    content: puzzle,
    answer: progress,
    onChange,
    onSkip,
    onNext,
    onReport,
    busy,
    error,
    shell,
}: ExerciseScreenProps<WordSearchPuzzle, WordSearchProgress>) => {
    const { found, hinted } = progress;
    const [selected, setSelected] = useState<number[]>([]);
    /** Just completed in the grid; about to be asked. */
    const [matched, setMatched] = useState<string | null>(null);
    const [stage, setStage] = useState<MeaningStage>('asking');
    const [answer, setAnswer] = useState('');
    const [focused, setFocused] = useState(false);

    const askAbout = (word: string) => {
        setAnswer('');
        setStage('asking');
        setMatched(null);
        setSelected([]);
        onChange({ ...progress, asking: word });
    };

    useEffect(() => {
        if (!matched) return;
        const timer = setTimeout(() => askAbout(matched), REVEAL_MS);
        return () => clearTimeout(timer);
        // The grid is locked while a word is matched, so progress can't change underneath.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [matched]);

    const remaining = puzzle.words.filter(word => !found.includes(word.italian));
    const finished = remaining.length === 0;
    const asking = remaining.find(word => word.italian === progress.asking);

    const toggle = (cell: number) => {
        const next = selected.includes(cell)
            ? selected.filter(item => item !== cell)
            : [...selected, cell];
        setSelected(next);
        setMatched(matchSelection(remaining, next)?.italian ?? null);
    };

    const check = (value: string) => {
        if (!asking || !value.trim()) return;
        Keyboard.dismiss();
        setFocused(false);
        setAnswer(value);
        setStage(isMeaningCorrect(asking, value) ? 'right' : 'wrong');
    };

    const showMeaning = () => {
        Keyboard.dismiss();
        setFocused(false);
        setStage('shown');
    };

    if (asking) {
        const answered = stage === 'right' || stage === 'shown';
        const keys: KeyProps[] = answered
            ? [{
                label: 'CONTINUE',
                glyph: '→',
                hint: 'Back to the grid',
                onPress: () => onChange({ ...progress, found: [...found, asking.italian], asking: null }),
                hot: true,
            }]
            : [
                { label: 'SHOW ME', glyph: '?', hint: 'Show the meaning', onPress: showMeaning },
                { label: 'ENTER', glyph: '⏎', hint: 'Check your answer', onPress: () => check(answer), hot: true, disabled: !answer.trim(), span: 2 },
            ];

        return (
            <InstrumentShell key="meaning" {...shell} channel="word_search" keys={keys} focused={focused}>
                <WordMeaning
                    word={asking}
                    stage={stage}
                    value={answer}
                    onChange={value => {
                        setAnswer(value);
                        if (stage === 'wrong') setStage('asking');
                    }}
                    onSubmit={check}
                    onFocusChange={setFocused}
                />
                {stage !== 'asking' && (
                    <SomethingWrong onPress={() => onReport({ word: asking, typed: answer, stage })} />
                )}
            </InstrumentShell>
        );
    }

    const nextHint = remaining.find(word => !hinted.includes(word.italian));
    const keys: KeyProps[] = finished
        ? [{ label: 'NEXT', glyph: '→', hint: 'Next exercise', onPress: onNext, hot: true, busy }]
        : [
            { label: 'SKIP', glyph: '↷', hint: 'Skip this exercise', onPress: onSkip, disabled: busy || matched !== null },
            {
                label: 'HINT',
                glyph: '?',
                hint: 'Show a first letter',
                onPress: () => { if (nextHint) onChange({ ...progress, hinted: [...hinted, nextHint.italian] }); },
                disabled: !nextHint || matched !== null,
            },
            {
                label: 'CLEAR',
                glyph: '×',
                hint: 'Unselect every letter',
                onPress: () => setSelected([]),
                disabled: selected.length === 0 || matched !== null,
            },
        ];

    return (
        <InstrumentShell key="grid" {...shell} channel="word_search" keys={keys}>
            <Prompt size="medium">{finished ? 'Trovate tutte!' : 'Trova le parole'}</Prompt>
            <Cue style={styles.cue}>
                {finished ? '→ you found them all' : `→ find the hidden words · ${found.length} / ${puzzle.words.length}`}
            </Cue>
            <LetterGrid
                puzzle={puzzle}
                selected={selected}
                found={puzzle.words.filter(word => found.includes(word.italian)).flatMap(word => word.cells)}
                onToggle={toggle}
                disabled={finished || busy || matched !== null}
            />
            <WordSlots words={puzzle.words} found={found} hinted={hinted} />
            <SomethingWrong onPress={() => onReport()} />
            {error && <Text style={styles.error}>{error}</Text>}
        </InstrumentShell>
    );
};

const styles = StyleSheet.create({
    cue: {
        marginTop: 4,
        marginBottom: 18,
    },
    error: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 20,
        marginTop: 16,
    },
});
