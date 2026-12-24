import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Cue, InstrumentShell, Meter, Prompt } from '../../components/instrument';
import type { KeyProps } from '../../components/instrument';
import { FsDayRepo } from '../../data/firestore/fs-day-repo';
import { todayKey } from '../../domain';
import type { Competency, DailyExercises, DaySummary } from '../../domain';
import { reportError } from '../../services/monitoring/sentry';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    learnerId: string;
    competencies: Competency[];
    daily: DailyExercises | null;
    /** Today's exercises are used up. */
    finished: boolean;
    /** Back to the current exercise. Omitted when there isn't one. */
    onClose?: () => void;
    /** Checks for new exercises, e.g. when the app was left open overnight. */
    onCheckAgain?: () => void;
}

const dayRepo = new FsDayRepo();

const points = (value: number) => Math.round(value * 100);

/** Today's score: what moved up and what slipped (docs/progression.md). */
export const ScoreScreen = ({ learnerId, competencies, daily, finished, onClose, onCheckAgain }: Props) => {
    const [summary, setSummary] = useState<DaySummary | null>(null);
    const [failed, setFailed] = useState(false);
    const mounted = useRef(true);

    const load = useCallback(async () => {
        setFailed(false);
        try {
            const loaded = await dayRepo.get(learnerId, todayKey());
            if (mounted.current) setSummary(loaded);
        } catch (err) {
            console.error('Loading today failed', err);
            reportError(err, { stage: 'score' });
            if (mounted.current) setFailed(true);
        }
    }, [learnerId]);

    useEffect(() => {
        mounted.current = true;
        void load();
        return () => { mounted.current = false; };
    }, [load]);

    const names = new Map(competencies.map(item => [item.id, item.name]));
    const moved = Object.entries(summary?.changes ?? {})
        .map(([id, { before, after }]) => ({
            id,
            name: names.get(id) ?? id,
            after,
            delta: points(after) - points(before),
        }))
        .filter(item => item.delta !== 0)
        .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

    const sections = [
        { heading: 'MOVED UP', items: moved.filter(item => item.delta > 0) },
        { heading: 'SLIPPED', items: moved.filter(item => item.delta < 0) },
    ].filter(section => section.items.length > 0);

    const keys: KeyProps[] = [];
    if (onClose) keys.push({ label: 'BACK', glyph: '←', hint: 'Back to the exercise', onPress: onClose });
    if (failed) {
        keys.push({ label: 'RETRY', glyph: '↺', hint: 'Load today again', onPress: () => void load(), hot: true });
    } else if (onCheckAgain) {
        keys.push({ label: 'CHECK AGAIN', glyph: '↺', hint: 'See if there are new exercises', onPress: onCheckAgain });
    }

    return (
        <InstrumentShell status={daily ? dailyReadout(daily) : 'TODAY'} keys={keys}>
            <Prompt>{finished ? 'Per oggi è tutto.' : 'Oggi'}</Prompt>
            <Cue>{finished ? "→ that's all for today" : '→ today so far'}</Cue>

            {failed && <Text style={styles.error}>Couldn't load today's score. Check your connection and try again.</Text>}
            {!summary && !failed && <ActivityIndicator color={colours.signal} style={styles.loading} />}

            {summary && (
                <>
                    <Text style={styles.answered}>
                        {summary.answered === 1 ? '1 exercise answered' : `${summary.answered} exercises answered`}
                    </Text>

                    {sections.map(({ heading, items }) => (
                        <View key={heading} style={styles.section}>
                            <Text style={styles.heading}>{heading}</Text>
                            {items.map(item => (
                                <Meter
                                    key={item.id}
                                    label={item.name}
                                    value={item.after}
                                    warn={item.delta < 0}
                                    readout={item.delta > 0 ? `+${item.delta}` : `${item.delta}`}
                                />
                            ))}
                        </View>
                    ))}

                    {sections.length === 0 && (
                        <Text style={styles.note}>
                            {summary.answered === 0
                                ? 'Nothing answered yet today. Take your time.'
                                : 'Your bars are where they started today. Exercises where you read a lesson don\'t move them.'}
                        </Text>
                    )}
                </>
            )}

            {finished && <Text style={styles.goodbye}>A domani!</Text>}
        </InstrumentShell>
    );
};

/** "04 / 12", or "00 / 12" when the count is from an earlier day. */
export const dailyReadout = ({ day, used, limit }: DailyExercises) => {
    const pad = (value: number) => String(value).padStart(2, '0');
    return `${pad(day === todayKey() ? used : 0)} / ${pad(limit)}`;
};

const styles = StyleSheet.create({
    loading: {
        marginTop: 60,
    },
    error: {
        color: colours.signal,
        fontFamily: typography.mono,
        fontSize: 13,
        lineHeight: 20,
        marginTop: 26,
    },
    answered: {
        color: colours.secondary,
        fontFamily: typography.regular,
        fontSize: 17,
        marginTop: 26,
    },
    section: {
        marginTop: 30,
        gap: 10,
    },
    heading: {
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 11,
        letterSpacing: 1.2,
    },
    note: {
        color: colours.secondary,
        fontFamily: typography.regular,
        fontSize: 15,
        lineHeight: 23,
        marginTop: 16,
    },
    goodbye: {
        color: colours.text,
        fontFamily: typography.medium,
        fontSize: 20,
        marginTop: 36,
    },
});
