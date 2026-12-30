import { requireText, InvalidInputError } from '../shared/form-error';
import { WeightUnit, parseWeight } from '../shared/weight';
import { today } from '../shared/dates';

const MIN_WEIGHT = 10_000;
const MAX_WEIGHT = 500_000;

/** Weight of the user on a day. */
export interface WeighIn {
  id: string;
  date: string;
  /** Weight in grams. */
  weight: number;
}

/** Weigh-in with the difference from the one before, or `null` if it is the first one. */
export interface WeighInChange extends WeighIn {
  change: number | null;
}

/** Body weight typed by the user in grams, or `null` if it is not the one of a person. */
export function validBodyWeight(text: string, unit: WeightUnit): number | null {
  const weight = parseWeight(text, unit);
  return weight !== null && weight >= MIN_WEIGHT && weight <= MAX_WEIGHT ? weight : null;
}

/**
 * Checks what the user typed.
 *
 * @throws InvalidInputError if the day or the weight are missing or impossible
 */
export function toWeighIn(id: string, date: string, weightText: string, unit: WeightUnit): WeighIn {
  requireText(date, 'Choose the day');
  if (date > today()) {
    throw new InvalidInputError('The day cannot be in the future');
  }
  const weight = validBodyWeight(weightText, unit);
  if (weight === null) {
    throw new InvalidInputError('Check your weight');
  }
  return { id, date, weight };
}

/** Adds to each weigh-in its difference from the one before. They go from the oldest one. */
export function withChanges(weighIns: WeighIn[]): WeighInChange[] {
  return weighIns.map((weighIn, index) => ({
    ...weighIn,
    change: index === 0 ? null : weighIn.weight - weighIns[index - 1].weight,
  }));
}
