import { Decimal } from 'decimal.js';

/** Grams per square millimeter that make one kilogram per square meter. */
const SCALE = 1000;
const DECIMALS = 1;
/** Below this age the World Health Organization uses tables by age and sex instead. */
const ADULT_AGE = 20;

/** Categories of the World Health Organization, from the highest one, with their lowest index. */
const CATEGORIES = [
  { from: 30, label: 'Obesity' },
  { from: 25, label: 'Overweight' },
  { from: 18.5, label: 'Normal weight' },
  { from: 0, label: 'Underweight' },
];

/** Body mass index with one decimal, from a weight in grams and a height in millimeters. */
export function bodyMassIndex(weight: number, height: number): number {
  return new Decimal(weight)
    .times(SCALE)
    .dividedBy(new Decimal(height).pow(2))
    .toDecimalPlaces(DECIMALS)
    .toNumber();
}

/**
 * Category of an index, or `null` for those who are not adults yet. It uses the rounded index, so
 * that the category always agrees with the number on the screen.
 */
export function bmiCategory(index: number, age: number): string | null {
  if (age < ADULT_AGE) {
    return null;
  }
  return CATEGORIES.find(({ from }) => index >= from)?.label ?? null;
}
