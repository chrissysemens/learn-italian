Last reviewed 2026-12-24. Progression (the day, Teach Me, moving up and back) is decided in [docs/progression.md](docs/progression.md).

# Next Up

Agreed with the founder on 2026-12-24. The first progression list (welcome card, Teach Me, journal, daily count, Ripasso, levels) is built; see Done.

1. **Test with an Italian speaker (from 2026-12-26).** Do about 30 exercises, some with deliberate mistakes. Note unnatural sentences, wrong corrections and unfair marks. Check the A1 and A2 word lists and the A2 skills too.
2. **Say that AI is used, and let learners report mistakes** (section 3).
3. **Shorten the time to finish a level** (section 5).
4. **Spending dashboard** (section 6).
5. **Try it with 3 to 5 other people**, and watch where they get stuck.

Small jobs to fit in between:

- Before launch, bring the free daily limit down from its testing value of 50 (`functions/src/usage/daily-exercises.ts`).
- Fill in the `gpt-6-luna` prices in `functions/src/usage/pricing.ts`. Until then, no cost per exercise is recorded.
- Go through the `npm audit` findings in the app and in `functions`.

# Done

- Welcome card, Teach Me and the journal, resuming an unfinished exercise, the daily count and score screen, Ripasso, the daily word search, and moving between A1 and A2. Still to watch: that lessons never give the answer away.
- Exercise types: Completa, translation both ways, Rispondi (on-device speech) and Dialogo. Adding a type is described in the README.
- Sign-in with Google or an emailed code, a one-time name step, and sign-out.
- Firestore rules: learners can only reach their own data. AI functions require sign-in and have a daily call cap.
- Error reporting with Sentry, and token logging for every AI call.
- Dev builds call the deployed functions unless `EXPO_PUBLIC_FUNCTIONS_EMULATOR_HOST` is set.

# Must Have

These are required for a coherent V1 learning loop. Build them in roughly this order.

## 1. Curriculum and learner identity

### A2 curriculum, then B1 and up

Only A1 has competencies and topics (`src/curriculum/A1`: 32 competencies, 13 topics). `getCompetencies` and `getTopics` return nothing for other levels.

- Start from the syllabuses already in `ladder/` (`A2.md` to `C2.md`), which list the grammar, topics and goals for each level.
- Map A2 first, into `src/curriculum/A2/competencies.json` and `topics.json` in the A1 format.
- Keep each competency small enough to test in one exercise. This gets harder higher up, where skills such as arguing a point or changing register are less clear-cut than a verb form. B1+ may need competencies based on what the learner can do, not only on grammar.
- Check that prompts, text length limits and exercise types suit each new level.
- Have a fluent speaker review each level before release.

### A1 error rule taxonomy

Populate competency-specific `errorRules` for the A1 curriculum. So far only `a1-present-fare` has them.

- Keep rule IDs stable once learner errors can be persisted against them.
- Rules should describe distinct, trackable mistakes rather than generic "wrong answer" categories.
- Avoid duplicating the same semantic error under multiple rules.
- Review rules alongside the real evaluator implementation.

### Learner identification

- Done: learners sign in with Firebase Auth (Google), and each learner is `learners/{uid}`.
- Done: email OTP sign-in.
- Next: a magic-link fallback, and Facebook/Apple if the app goes to iOS (Apple requires Sign in with Apple alongside other social logins).
- Consider App Check (Play Integrity), so only the real app can call the functions.

## 2. Core learning surface

### Main learning surface

- Keep the primary exercise screen minimal and instrument-like ("Strumento"): dark matte surface, one signal colour, restrained typography, and soft transitions.
- Avoid gamified visual noise, cartoon characters, bright colours, and large action buttons.
- Give each exercise type its own presentation component while sharing the same minimal shell.
- Keep header navigation minimal: menu, journal, and progress.

### Visual direction

- Direction chosen: "Strumento", a small piece of hardware for Italian. Restrained instrument interfaces: generous negative space, thin line-work, simple geometry, and tactile matte surfaces.
- Dark matte surface (`#151618`) with a single signal orange (`#FF6A2B`) reserved for focus, the primary key, corrections and the weakest competencies.
- Inter Tight for Italian prompts and prose; JetBrains Mono for labels, readouts and the answer display. Keep mono away from long reading.
- Exercise types are "channels" (channel strip under the readout); mastery is shown as segmented level meters (the progress "mixer").
- Controls are hardware-style keys integrated into the surface (LEARN / SKIP / ENTER); Return still submits.
- Allow exercise types to have distinct compositions while sharing the same visual language (`InstrumentShell`).
- Later: an optional light "paper" variant using the same layout and tokens.

### Describe images

- Generate an accompanying image per Describe exercise in the house style: thin off-white line-art on the dark surface, one signal-orange accent on the subject, no fills, text or shading.
- Until then, `Scope` draws a placeholder; pass `imageUri` when images exist.

### Answer focus mode

- Tapping the answer area transitions into a dedicated answering state.
- Hide non-essential screen content while the keyboard is open.
- Centre the answer area in the usable space above the keyboard.
- Pressing Return submits the answer and dismisses the keyboard.
- Do not provide an explicit submit button.
- Treat the transition as a first-class UX interaction rather than relying only on default text-input/keyboard behaviour.

### Icon interactions

- Use small monochrome icons for primary actions rather than conventional buttons.
- Use a teacher's hat icon for Teach Me, placed near the exercise, and a skipping-rope-style icon for Skip.
- Show explanatory labels during the learner's initial experience; allow labels to disappear once familiar.
- Long press reveals an icon label without performing the action.
- Normal tap performs the action.
- Provide accessibility labels independently of visible labels.

### Mixer

- Perhaps add "PRACTISE THIS" for a chosen weak skill.
- Long names are cut off ("PRESENT TENSE: -…").
- Make the difference between "—" (not tried) and "0" clear.

### Which skills come up

- Done: skills at 80 or above come up about a third as often (`build-competency-candiates.ts`).

### Conversation (Dialogo) partner behaviour by level

Decided 2026-12-22. A1 ships with the partner **always playing along**: they work out what the learner meant and carry on, with no explicit corrections during the chat. A light ● marks a turn with a mistake, and the full review comes at the end. The rule lives in `functions/src/prompts/conversation-turn.ts` (`unclearItalianRule`).

Further up the ladder:

- **B (B1+):** the partner asks for clarification when the meaning genuinely breaks ("Scusa, intendi *ieri* o *domani*?"), but never for small slips.
- **C (optional "hard mode"):** the partner takes mistakes literally ("Ah, *domani* sei andato al mare?"). It's memorable, but can feel harsh, so make it opt-in.

## 3. Answer feedback and attempt state

### Error feedback UI

- Highlight the exact learner text associated with each `DetectedError.range`.
- Use the same visual identifier/colour for the highlighted text and its feedback item.
- Allow multiple independently highlighted errors in one answer.
- Validate that `answer.slice(range.start, range.end)` matches `learnerForm`.
- For an entirely incorrect/non-responsive answer, show answer-level feedback rather than artificially annotating every word.

### AI notice and reporting mistakes

The AI writes the exercises and marks the answers, so some will be wrong. Say so openly, and make it easy to tell us.

- **Notice:** say that exercises, feedback and lessons are written by AI and can contain mistakes. Put it on the welcome card and About, and a short line near the review. The website and store listing should say it too.
- **Report:** a small "Something wrong?" on the review, the lesson and the word search. Offer a few reasons (the Italian is wrong, my answer was right, the explanation is wrong, something else) and an optional note.
- Save the whole exercise with each report: content, answer, evaluation, level, skill, type and model. Otherwise it can't be looked into.
- A reported mark shouldn't count against the learner. Decide whether to undo its change to the bars straight away or after someone has checked it.
- **Fixing them:** read the reports in the dashboard. Correct word lists directly, and turn repeated mistakes into prompt rules or examples.
- **Feeding them back:** keep confirmed mistakes as a test set, and run it whenever a prompt or the model changes. Never put a learner's note straight into a prompt: someone has to check it first.
- Check Google Play's rules on AI-generated content, which may require a way to report it in the app.

### Assisted attempts

Answers submitted after "Teach me" are assisted attempts.

- Replace the hardcoded `assisted` value in the test harness with UI-owned attempt state.
- Selecting Learn marks the current exercise attempt as assisted.
- Returning from the lesson preserves the assisted state for the original exercise.
- Evaluate them and show normal linguistic feedback.
- Do not update mastery or confidence.
- Do not count them as evidence that a recurring error is improving/resolved.
- Starting or skipping to a new exercise resets assisted state to `false`.
- Retest later with a fresh unassisted exercise.

### Skip

- Skipping an exercise is not negative mastery evidence.
- Skip abandons the current exercise without evaluation or learner-state updates.
- Starting the next exercise resets assisted state to `false`.
- When usage limits are introduced, generating an exercise consumes usage; skipping neither refunds nor consumes an additional unit.

## 4. Teach Me and journal foundation

### Teach Me / lesson mode

- Each exercise can offer "Teach me this".
- Lesson layout: key words, the grammar rule, then an example.
- Opening a lesson doesn't use up one of the day's exercises.
- Remove the current exercise from view and generate a short, targeted lesson for what is needed to understand it without revealing its answer.
- Lesson generation receives the actual exercise and relevant curriculum context.
- Keep lesson generation separate from exercise generation/evaluation.
- A small back action restores the original exercise and its state.
- Do not visually penalise or label the learner for requesting help.
- Later test the competency independently with a fresh exercise.

Potential contract:

- `LessonGenerator`
- `GenerateLessonRequest`
- `Lesson`
- Consider renaming `NewLesson` to better reflect its role as lesson creation input.

### Learning Journal

- Persist every generated Teach Me lesson.
- Treat lessons as immutable historical artifacts: revisiting a lesson shows the original lesson rather than regenerated content.
- Give each learner's lessons a monotonically increasing sequence number: Lesson 1, Lesson 2, ...
- Keep the sequence number as presentation/domain data; it does not need to be the Firestore document ID.
- Open the journal on the learner's most recent lesson.
- Support simple previous/next navigation through lesson history.
- Communicate the learner's journey by keeping old lessons visible even after they become easy.

### Lesson persistence implementation

- Return to replace the mocked `FsLessonRepo` implementation with Firestore persistence, including transactional sequence assignment and latest/sequence-based lesson retrieval.

## 5. Learning-state integrity

### Current learner-error approach

- A persistent `LearnerError` represents an underlying recurring problem.
- Match recurring errors using `competencyId + errorType`.
- `learnerForm`, `correctedForm`, and `explanation` represent the most recent occurrence.
- Increment `occurrences` when the same underlying error is detected again.

### Unmapped learner errors

- `DetectedError.competencyId` is optional.
- Errors associated with a competency can be tracked as recurring learner errors using `competencyId + errorType`.
- Errors without a `competencyId` can still be shown to the learner as feedback but are not persisted as recurring competency errors.

### Learner error evidence

V1 heuristic:

- Positive competency evidence plus absence of a particular error is a reasonable heuristic for now.

### Shorten the time to finish a level

A1 takes too long. Lowering the 80 threshold was the first idea, but simulations show **it hardly helps. How far a bar moves per answer matters much more.**

Practice days to finish A1 at 12 exercises a day (medians of 60 runs of the app's own code):

| Setting | 95% right | 85% right | 75% right |
|---|---|---|---|
| Now: 80, bars move 5 points | 64 | 84 | 128 |
| Threshold 75 | 62 | 83 | 124 |
| Threshold 70 | 59 | 79 | 122 |
| 80 held for 3 days instead of 5 | 62 | 82 | 126 |
| 80, bars move 7.5 points | 47 | 62 | 94 |
| **75, bars move 7.5 points** | **44** | **58** | **89** |
| 80, bars move 10 points | 36 | 47 | 76 |

- Suggested: threshold 75 and 7.5 points (`READY_MASTERY` in `level-progress.ts`, `BASE_MASTERY_CHANGE` in `calculate-mastery.ts`). Not agreed yet.
- Bigger steps also make a wrong answer cost more, and mean fewer right answers prove a skill: about 10 instead of 16. Re-check the "under 10" rule for moving back if this changes.
- Learners should also feel progress before the end of a level, for example when a skill first reaches the threshold.

## 6. Usage and subscriptions before commercial launch

### Spending dashboard

A private web page, which can later be part of the Percoso website.

- Start with charts of requests, tokens and total cost per day, split by stage and exercise type. Then cost per exercise and per learner, active learners, and mistake reports.
- The data is already in `aiUsage`, but **costs stay empty until the prices are in** `functions/src/usage/pricing.ts`. Do that first. Past calls have token counts, so their cost can be worked out afterwards.
- Lock it down on the server, not only by hiding the page: sign in with Firebase, and have the function check the founder's account. Don't open `aiUsage` in the Firestore rules.
- Show daily totals, so opening the page doesn't read every call.

### Free and Pro

- Support free and paid access tiers.
- Give free learners a configurable daily number of exercises (starting point: 10–15).
- Keep the allowance configurable rather than hardcoding values such as 10, 15, or 20 in learning-domain logic.
- Use up one of the day's exercises when a new AI-generated exercise is created, not when it is answered.
- Do not consume an additional unit when skipping; the skipped exercise has already consumed its generation unit.
- Give paid learners a higher daily number of exercises, still capped (starting point: 50–100). Raise `DAILY_AI_CALL_LIMIT` to match, because it's only an abuse guard.
- The limit counts exercises, not AI calls. Heavier exercises are absorbed.
- Keep usage and billing separate from mastery, confidence, and learner progression.
- Add server-side usage enforcement before commercial launch; do not trust client-side counters.
- Consider separate internal abuse and cost controls for Teach Me, evaluation, and other model operations without exposing API-call accounting to the learner.
- Determine final allowances and paid pricing from measured real-world model usage and costs during testing.
- Measurement is in place: every OpenAI call writes an `aiUsage` document (server-only) with the stage, exercise type, learner, and token counts, plus an estimated cost once `functions/src/usage/pricing.ts` is filled in. `learnerId` is the signed-in user's uid, and a per-user daily cap (`usageDaily`) guards cost.

## 7. Before release

- Play internal testing build.
- Account deletion and a privacy policy. Check Google Play's current requirements.
- Check Google Play's billing rules before building Pro.

# Should Have

These improve quality, maintainability, or insight after the core loop is working.

## Confidence model

Current limitation accepted for now:

- Ten identical easy questions could theoretically produce `confidence: 1`.

Future improvement:

- Make confidence account for question variety.
- Make confidence account for time, including spacing and recency of attempts.

## Error feedback interaction

- Consider interaction later: tapping an error highlights or scrolls to its corresponding explanation.

## Learner error history

- Consider storing individual error occurrences/history for analytics and learning insights.
- Preserve previous learner forms and corrections if historical examples become useful.
- Consider whether error recurrence should account for time/spacing when determining `active`, `improving`, and `resolved`.

## Learner error evidence refinement

- A competency may have several error types, and demonstrating the competency does not always prove that a particular historical error was tested.
- Let evaluator or exercise metadata explicitly identify which error rules an attempt provided evidence against.
- Give error lifecycle its own pure state transition function rather than putting the logic directly in `LearningService`.

# Could Have

These are useful experiments or analytics once the product has real usage data.

## Later exercise ideas

- **Lesson (read-only):** a short lesson to read, with nothing to answer. Unlike Teach Me, the learner doesn't ask for it: the app offers it, for example before a skill they haven't met yet. It can share the Teach Me layout and be saved to the journal. Decide whether it uses up one of the day's exercises.
- **Daily word search (game):** find Italian words hidden in a grid, then say what each one means. A break from typing.
  - Built: an exercise type like the others, picked at random, given to each learner at most once a day (even if skipped). It uses up one of the day's exercises and moves no bars. A function stores a new A1 and A2 puzzle every midnight in Italy (`wordSearches/{level}/days/{day}`). Still to do: word lists for B1 and up.
  - One puzzle a day per level, shared by every learner at that level, and shown at most once a day.
  - Build the grid in code, not with AI. The app only needs a list of words with their accepted meanings, so checking an answer can be free too.
  - Generate it on the server once a day and store it, so everyone gets the same one.
  - Keep it unhurried: no timer or leaderboard.
- **New types for higher levels:** A2 can probably use the current types. B1 and up may need new ones for opinions, storytelling and register. Add them as each level needs them.
- Listening-only mode for Rispondi and Dialogo.
- **Speaking.** A phone can usually turn speech into text, which would show whether the words were understood. Judging pronunciation is much harder. Look at this after the first release.
- Descrivi: settle whether a picture has one clear answer or several acceptable ones before generating images.

## Level checkpoint

- Add the mixed checkpoint from `ladder/A1.md` before moving up. The first version uses the bars alone.

## Unmapped learner errors

- Decide whether non-competency errors such as spelling should also be persisted and tracked over time.
- If so, define a stable identity/matching strategy for those errors.

## Skip analytics

- Consider tracking skip frequency separately as learner/product analytics later.

# Won't Have Yet

Explicitly defer these from V1 to keep the product focused.

- Journal folders, categories, search, or other library-style UI.
- Treating skipped exercises as learner-state evidence; skips remain separate product analytics only.
