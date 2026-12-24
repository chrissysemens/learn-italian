import type { LessonContent } from '@percoso/shared';
import { StyleSheet, Text, View } from 'react-native';

import { colours } from '../theme/colours';
import { typography } from '../theme/typography';
import { Listen, Prompt } from './instrument';

interface Props {
    lesson: LessonContent;
}

/** A lesson's content: key words, the rule and examples. Used by Teach Me and the journal. */
export const LessonBody = ({ lesson }: Props) => (
    <View>
        <Prompt size="medium">{lesson.title}</Prompt>

        {lesson.keyWords.length > 0 && (
            <View style={styles.section}>
                <Text style={styles.heading}>KEY WORDS</Text>
                {lesson.keyWords.map((word, index) => (
                    <View key={index} style={styles.word}>
                        <Text style={styles.italian}>{word.italian}</Text>
                        <Text style={styles.english}>{word.english}</Text>
                    </View>
                ))}
            </View>
        )}

        <View style={styles.section}>
            <Text style={styles.heading}>THE RULE</Text>
            <Text style={styles.prose}>{lesson.rule.explanation}</Text>
            {lesson.rule.forms.length > 0 && (
                <View style={styles.forms}>
                    {lesson.rule.forms.map((form, index) => (
                        <Text key={index} style={styles.form}>{form}</Text>
                    ))}
                </View>
            )}
        </View>

        {lesson.examples.length > 0 && (
            <View style={styles.section}>
                <Text style={styles.heading}>EXAMPLES</Text>
                {lesson.examples.map((example, index) => (
                    <View key={index} style={styles.example}>
                        <Text style={styles.italian}>{example.italian}</Text>
                        <Text style={styles.english}>{example.english}</Text>
                        <Listen text={example.italian} />
                    </View>
                ))}
            </View>
        )}
    </View>
);

const styles = StyleSheet.create({
    section: {
        marginTop: 30,
        gap: 10,
    },
    heading: {
        color: colours.muted,
        fontFamily: typography.monoMedium,
        fontSize: 11,
        letterSpacing: 1.2,
        marginBottom: 2,
    },
    word: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        columnGap: 16,
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: colours.line,
    },
    italian: {
        color: colours.text,
        fontFamily: typography.medium,
        fontSize: 17,
        lineHeight: 24,
    },
    english: {
        color: colours.secondary,
        fontFamily: typography.regular,
        fontSize: 15,
        lineHeight: 24,
    },
    prose: {
        color: colours.text,
        fontFamily: typography.regular,
        fontSize: 16,
        lineHeight: 25,
    },
    forms: {
        backgroundColor: colours.display,
        borderRadius: 10,
        padding: 14,
        gap: 4,
    },
    form: {
        color: colours.text,
        fontFamily: typography.mono,
        fontSize: 14,
        lineHeight: 22,
    },
    example: {
        paddingVertical: 6,
    },
});
