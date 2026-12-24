import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

import type { PlacedWord, WordSearchPuzzle } from '../../domain';
import { Cue, InstrumentShell, Prompt } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { LetterGrid } from '../../components/word-search/letter-grid';
import { WordMeaning } from '../../components/word-search/word-meaning';
import type { MeaningStage } from '../../components/word-search/word-meaning';
import { WordSlots } from '../../components/word-search/word-slots';
import { isMeaningCorrect, matchSelection } from '../../services/word-search/check-word-search';

/** Long enough to see the finished word light up before the screen changes. */
const REVEAL_MS = 550;

interface Props {
    puzzle: WordSearchPuzzle;
    level?: string;
    /** Leaves the word search, finished or not. */
    onClose: () => void;
}

/** Find the hidden Italian words, then say what each one means. No timer, no score. */
export const WordSearchScreen = ({ puzzle, level, onClose }: Props) => {
    const [selected, setSelected] = useState<number[]>([]);
    const [found, setFound] = useState<PlacedWord[]>([]);
    const [hinted, setHinted] = useState<PlacedWord[]>([]);
    /** Just completed in the grid; about to be asked. */
    const [matched, setMatched] = useState<PlacedWord | null>(null);
    const [asking, setAsking] = useState<PlacedWord | null>(null);
    const [stage, setStage] = useState<MeaningStage>('asking');
    const [answer, setAnswer] = useState('');
    const [focused, setFocused] = useState(false);

    useEffect(() => {
        if (!matched) return;
        const timer = setTimeout(() => {
            setAnswer('');
            setStage('asking');
            setAsking(matched);
            setMatched(null);
        }, REVEAL_MS);
        return () => clearTimeout(timer);
    }, [matched]);

    const remaining = puzzle.words.filter(word => !found.includes(word));
    const finished = remaining.length === 0;

    const toggle = (cell: number) => {
        const next = selected.includes(cell)
            ? selected.filter(item => item !== cell)
            : [...selected, cell];
        setSelected(next);
        setMatched(matchSelection(remaining, next));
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

    const backToGrid = () => {
        if (!asking) return;
        setFound([...found, asking]);
        setSelected([]);
        setAsking(null);
    };

    const status = `${found.length} / ${puzzle.words.length}`;

    if (asking) {
        const answered = stage === 'right' || stage === 'shown';
        const keys: KeyProps[] = answered
            ? [{ label: 'CONTINUE', glyph: '→', hint: 'Back to the grid', onPress: backToGrid, hot: true }]
            : [
                { label: 'SHOW ME', glyph: '?', hint: 'Show the meaning', onPress: showMeaning },
                { label: 'ENTER', glyph: '⏎', hint: 'Check your answer', onPress: () => check(answer), hot: true, disabled: !answer.trim(), span: 2 },
            ];

        return (
            <InstrumentShell key="meaning" level={level} status={status} keys={keys} focused={focused}>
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
            </InstrumentShell>
        );
    }

    const nextHint = remaining.find(word => !hinted.includes(word));
    const keys: KeyProps[] = finished
        ? [{ label: 'DONE', glyph: '→', hint: 'Leave the word search', onPress: onClose, hot: true }]
        : [
            { label: 'BACK', glyph: '←', hint: 'Leave the word search', onPress: onClose },
            {
                label: 'HINT',
                glyph: '?',
                hint: 'Show a first letter',
                onPress: () => { if (nextHint) setHinted([...hinted, nextHint]); },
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
        <InstrumentShell key="grid" level={level} status={status} keys={keys}>
            <Prompt size="medium">{finished ? 'Trovate tutte!' : 'Trova le parole'}</Prompt>
            <Cue style={{ marginTop: 4, marginBottom: 18 }}>
                {finished ? '→ you found them all' : '→ find the hidden words'}
            </Cue>
            <LetterGrid
                puzzle={puzzle}
                selected={selected}
                found={found.flatMap(word => word.cells)}
                onToggle={toggle}
                disabled={finished || matched !== null}
            />
            <WordSlots words={puzzle.words} found={found} hinted={hinted} />
        </InstrumentShell>
    );
};
