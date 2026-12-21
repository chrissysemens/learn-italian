import { ExerciseType } from "../../../types";

/** Picks uniformly among the exercise types the app can currently run. */
export const selectExerciseType = (
  available: readonly ExerciseType[],
): ExerciseType => {
  if (available.length === 0) {
    throw new Error('No exercise types available.');
  }

  const index = Math.floor(
    Math.random() * available.length,
  );

  return available[index];
};
