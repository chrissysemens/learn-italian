import { StyleSheet, Text, View } from 'react-native';

import type { Competency, CompetencyProgress } from '../../domain';
import { InstrumentShell, Meter, Note, Strong } from '../../components/instrument';
import { colours } from '../../theme/colours';
import { typography } from '../../theme/typography';

interface Props {
    level: string;
    competencies: Pick<Competency, 'id' | 'name'>[];
    progress: Pick<CompetencyProgress, 'competencyId' | 'mastery'>[];
    onStart: () => void;
    onClose?: () => void;
}

/**
 * Progress "mixer": one level meter per competency at the learner's level.
 * The weakest competencies are marked in signal orange, which is also what the
 * weighted competency selection favours in the next session.
 */
export const MixerScreen = ({ level, competencies, progress, onStart, onClose }: Props) => {
    const masteryById = new Map(progress.map(item => [item.competencyId, item.mastery]));
    const rows = competencies.map(competency => ({
        id: competency.id,
        name: competency.name,
        mastery: masteryById.get(competency.id) ?? 0,
        practised: masteryById.has(competency.id),
    }));

    const overall = rows.length
        ? rows.reduce((sum, row) => sum + row.mastery, 0) / rows.length
        : 0;

    // Weakest among competencies already practised; unpractised ones show as idle.
    const weakest = rows
        .filter(row => row.practised)
        .sort((a, b) => a.mastery - b.mastery)
        .slice(0, 2);
    const weakIds = new Set(weakest.map(row => row.id));

    const keys = [
        ...(onClose ? [{ label: 'BACK', glyph: '←', hint: 'Back to the exercise', onPress: onClose }] : []),
        { label: 'START SESSION', glyph: '▶', hint: 'Start practising', onPress: onStart, hot: true, span: 2 },
    ];

    return (
        <InstrumentShell status="MIXER" keys={keys}>
            <View style={styles.big}>
                <Text style={styles.level}>{level}</Text>
                <Text style={styles.summary}>
                    {Math.round(overall * 100)}% · {rows.length} competencies
                </Text>
            </View>

            <View style={styles.meters}>
                {rows.map(row => (
                    <Meter
                        key={row.id}
                        label={row.name}
                        value={row.mastery}
                        warn={weakIds.has(row.id)}
                        idle={!row.practised}
                    />
                ))}
            </View>

            {weakest.length > 0 && (
                <Note style={styles.note}>
                    Orange = weakest. The next session is weighted towards{' '}
                    {weakest.map((row, index) => (
                        <Text key={row.id}>
                            {index > 0 && ' and '}
                            <Strong>{row.name.toLowerCase()}</Strong>
                        </Text>
                    ))}
                    .
                </Note>
            )}
        </InstrumentShell>
    );
};

const styles = StyleSheet.create({
    big: {
        flexDirection: 'row',
        alignItems: 'baseline',
        gap: 10,
    },
    level: {
        color: colours.text,
        fontFamily: typography.medium,
        fontSize: 64,
        lineHeight: 70,
        letterSpacing: -2.5,
    },
    summary: {
        color: colours.muted,
        fontFamily: typography.mono,
        fontSize: 12,
    },
    meters: {
        marginTop: 26,
        gap: 13,
    },
    note: {
        marginTop: 24,
    },
});
