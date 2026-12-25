# Progression

How a learner moves through Percoso: the day, getting help, moving up a level and moving back. Decided with the founder on 2026-12-24. Nothing here is built yet unless it says so.

## The principle

**Guided learning, not a quiz.**

Percoso is slow on purpose. Learners will get stuck, and that's where the learning happens. When they don't know something, they should stop, find out, and try to remember it before moving on. A few exercises done slowly beat fifty done fast.

**A companion, not a course.** Percoso is for English speakers who are already learning Italian, like the exercise book that goes with a course. It gives them practice, feedback and explanations. It doesn't promise to teach the language from nothing, and the welcome card, website and store listing should say so.

Check every feature against this. No timers, streak pressure, or rewards for speed.

## Welcome card

Shown once, on first sign-in. It can be opened again from the menu. Draft copy:

> **Ciao, {name}.**
>
> This isn't a quiz, and there's no clock.
>
> You'll get stuck. That's where the learning happens.
>
> When you don't know something, stop and go and find it: a dictionary, a translation site, a friend. Say it out loud. Try to remember it before you move on.
>
> A few exercises done slowly beat fifty done fast.
>
> **[ AVANTI ]**

Then, on its own screen so the card keeps to one message:

> **Where are you starting from?**
>
> **A1**: I'm new, or I know a few words and phrases.
>
> **A2**: I can talk about my day and say what I did yesterday.
>
> Not sure? Start with A1. You can change it in the menu at any time.
>
> **[ INIZIAMO ]**

"Ciao" rather than "Benvenuto": it's more informal, and it doesn't assume the learner's gender.

## The day

There are no sessions. The day is the unit.

- Each learner has a **daily number of exercises**. Starting points are 10–15 for free and 50–100 for Pro. Both are still capped.
- The final numbers come from measured cost per exercise (`aiUsage`). Keep them configurable.
- The limit counts **exercises, not AI calls**. Some exercises cost more than others, and we absorb that. The existing cap of 150 AI calls a day (`DAILY_AI_CALL_LIMIT`) stays as an abuse guard that normal use should never reach. Raise it before launching Pro.
- An exercise counts when it is **generated**. Skipping neither refunds it nor uses another.
- The server enforces the limit.
- The top bar shows the count, e.g. `04 / 12`.

### Score screen

Shown when the day's exercises are used up, and available at any time. It shows which skills moved up, which slipped, and "A domani!". Free learners also see the Pro offer here.

## Teach Me

A small teacher's hat button near the exercise. The full notes are in `TODO.md`, section 4.

- It swaps the exercise for a short lesson: **key words, the grammar rule, and an example**. It never gives the answer.
- Going back restores the exercise as it was.
- Asking for help is never penalised. The attempt becomes **assisted**: it gets normal feedback, but doesn't move the bars. The skill is tested again later with a fresh exercise.
- Every lesson is saved to the learning journal as Lesson 1, Lesson 2, and so on.
- Opening a lesson doesn't use up one of the day's exercises.

## Moving up a level

A learner is ready for the next level when **every bar is at 75 or above, held for 5 practice days**.

- **Every bar, not the average.** An average would hide a weak area.
- **75, not 100.** One mistake would knock a full bar down.
- **Practice days, not calendar days.** A practice day is a day with at least one evaluated exercise. If any bar is below 75 at the end of a practice day, the count restarts.

Then show a congratulations splash and ask "Vuoi passare ad A2?". The learner can say no and ask again later.

**Later:** add the mixed checkpoint described in `ladder/A1.md` (a conversation, some reading, some writing) as a step before moving up. The first version uses the bars alone.

### How long A1 would take

First simulated with the original rules (threshold 80, 5 points per answer, skills picked almost evenly), 32 A1 skills and 12 exercises a day, all unassisted:

| Answers right | 1 skill per exercise | 2 skills per exercise |
|---|---|---|
| 95% | 82 practice days | 45 |
| 85% | 113 | 63 |
| 75% | 195 | 95 |

These are medians of 25 runs, and only a rough guide: real evaluations give partial scores. At 85% right, that's two to four months **practising every day and using all 12 exercises**. It's about three to five months at 5 days a week, and five to nine months at 3 days a week.

If real use turns out slower, change how skills are chosen first. Exercises are currently picked almost evenly, so finished skills keep coming up. Favouring bars below 80 cut the 85% case from 113 days to 84.

**Now built:** finished skills come up about a third as often. On 2026-12-25 the threshold also went from 80 to 75, and bars now move 7.5 points per answer instead of 5. Practice days to finish A1, simulated with the app's own code, one skill per exercise and 12 exercises a day:

| Answers right | 80, 5 points | 75, 7.5 points |
|---|---|---|
| 95% | 64 | 44 |
| 85% | 84 | 60 |
| 75% | 128 | 87 |

Lowering the threshold alone hardly helped (84 to 83 days at 85% right). The bigger steps made the difference. The cost: a wrong answer also takes off more, and about 10 right answers finish a skill instead of 16.

## Moving back

**Offer, never force.** Struggling a little is part of learning, so this should be rare. It's the reverse of moving up: when **every bar is under 10 for 5 practice days in a row**, ask whether they'd like to go over the previous level again.

- **Only skills tried at least 5 times count, and there must be at least 5 of them.** New bars start at 0, so without this, learners who are doing fine would be offered a move back in their first week.
- Simulated over 40 days at 12 exercises a day, it's offered to almost nobody who gets 40% or more right, and to about 5% of those who get 30% right. It was 21% at 30% right before bars moved 7.5 points per answer.
- After "no thanks" or "not yet", don't ask again for 14 days.
- Learners can switch level themselves at any time from the menu, including ahead. Bars for every level are kept.

## Needed before this can ship

- **Keep the current exercise.** The app generates a new exercise every time it opens. Once exercises are counted, reopening the app would use one up. Save the unfinished exercise and restore it.

## Still to decide

- The final free and Pro numbers, and the price.

## Build order

1. Welcome card
2. Teach Me and the journal
3. Keep the current exercise, then the daily exercise count and score screen
4. Ripasso (review) exercises
5. Moving up and back, with the A2 curriculum
