import { InvalidInputError, requireText } from '../shared/form-error';
import { parseInteger } from '../shared/numbers';
import { WeightUnit, formatWeight, parseWeight, toWeightText } from '../shared/weight';

/** Exercise of a routine or of a workout. */
export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  /** Weight in grams, or `null` if it is done without any. */
  weight: number | null;
}

/** What the user types about an exercise. */
export interface ExerciseDraft {
  id: string;
  name: string;
  sets: string;
  reps: string;
  weight: string;
}

/** Fields of a new exercise. */
export function newExerciseDraft(): ExerciseDraft {
  return { id: crypto.randomUUID(), name: '', sets: '', reps: '', weight: '' };
}

/** Fields to edit an exercise. */
export function toExerciseDraft(exercise: Exercise, unit: WeightUnit): ExerciseDraft {
  return {
    id: exercise.id,
    name: exercise.name,
    sets: String(exercise.sets),
    reps: String(exercise.reps),
    weight: exercise.weight === null ? '' : toWeightText(exercise.weight, unit),
  };
}

/**
 * Checks what the user typed.
 *
 * @throws InvalidInputError if something is missing or is not a number
 */
export function toExercise(draft: ExerciseDraft, unit: WeightUnit): Exercise {
  const name = requireText(draft.name, 'Enter the name of each exercise');
  const sets = parseInteger(draft.sets);
  const reps = parseInteger(draft.reps);
  if (!sets || !reps) {
    throw new InvalidInputError(`Enter the sets and reps of ${name}`);
  }
  return { id: draft.id, name, sets, reps, weight: toWeight(draft.weight, name, unit) };
}

/** Text with the work of an exercise, such as "4 × 8 · 60 kg". */
export function describeExercise({ sets, reps, weight }: Exercise, unit: WeightUnit): string {
  const work = `${sets} × ${reps}`;
  return weight === null ? work : `${work} · ${formatWeight(weight, unit)}`;
}

function toWeight(text: string, name: string, unit: WeightUnit): number | null {
  // Zero also means that it is done without weight.
  if (!text || Number(text) === 0) {
    return null;
  }
  const weight = parseWeight(text, unit);
  if (weight === null) {
    throw new InvalidInputError(`Check the weight of ${name}`);
  }
  return weight;
}
