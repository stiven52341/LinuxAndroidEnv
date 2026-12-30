import { Decimal } from 'decimal.js';

import { formatNumber, parseDecimal } from './numbers';

/** Unit in which the user reads and types weights. They are always stored in grams. */
export type WeightUnit = 'kg' | 'lb';

const GRAMS: Record<WeightUnit, Decimal> = {
  kg: new Decimal(1000),
  lb: new Decimal('453.59237'),
};
const DECIMALS = 2;

/** Converts the text typed by the user into grams, or `null` if it is not a weight. */
export function parseWeight(text: string, unit: WeightUnit): number | null {
  const grams = parseDecimal(text)?.times(GRAMS[unit]).round().toNumber();
  return grams || null;
}

/** Weight in a unit, rounded to what the user can type. */
export function toUnit(grams: number, unit: WeightUnit): Decimal {
  return new Decimal(grams).dividedBy(GRAMS[unit]).toDecimalPlaces(DECIMALS);
}

/** Text of a weight for an input field; `parseWeight` converts it back. */
export function toWeightText(grams: number, unit: WeightUnit): string {
  return toUnit(grams, unit).toFixed();
}

/** Text of a weight for reading. */
export function formatWeight(grams: number, unit: WeightUnit): string {
  return `${formatNumber(toUnit(grams, unit))} ${unit}`;
}

/** Text of a difference of weight, always with its sign unless it is zero. */
export function formatWeightChange(grams: number, unit: WeightUnit): string {
  const sign = grams > 0 ? '+' : grams < 0 ? '−' : '';
  return `${sign}${formatWeight(Math.abs(grams), unit)}`;
}
