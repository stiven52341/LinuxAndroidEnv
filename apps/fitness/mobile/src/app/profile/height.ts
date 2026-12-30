import { Decimal } from 'decimal.js';

import { parseDecimal, parseInteger } from '../shared/numbers';

/** Unit in which the user reads and types the height. It is always stored in millimeters. */
export type HeightUnit = 'cm' | 'ft';

/** What the user types in the fields of the height: only the ones of the unit in use count. */
export interface HeightText {
  centimeters: string;
  feet: string;
  inches: string;
}

const MILLIMETERS_PER_CENTIMETER = 10;
const MILLIMETERS_PER_INCH = new Decimal('25.4');
const INCHES_PER_FOOT = 12;

/** Converts what the user typed into millimeters, or `null` if it is not a height. */
export function parseHeight(text: HeightText, unit: HeightUnit): number | null {
  const millimeters =
    unit === 'cm'
      ? parseDecimal(text.centimeters)?.times(MILLIMETERS_PER_CENTIMETER)
      : parseInches(text)?.times(MILLIMETERS_PER_INCH);
  return millimeters?.round().toNumber() || null;
}

/** Text of a height for the fields of both units. */
export function toHeightText(millimeters: number): HeightText {
  const inches = new Decimal(millimeters).dividedBy(MILLIMETERS_PER_INCH).round().toNumber();
  return {
    centimeters: new Decimal(millimeters).dividedBy(MILLIMETERS_PER_CENTIMETER).toFixed(),
    feet: String(Math.floor(inches / INCHES_PER_FOOT)),
    inches: String(inches % INCHES_PER_FOOT),
  };
}

function parseInches({ feet, inches }: HeightText): Decimal | null {
  const wholeFeet = parseInteger(feet);
  const otherInches = parseInteger(inches || '0');
  if (wholeFeet === null || otherInches === null || otherInches >= INCHES_PER_FOOT) {
    return null;
  }
  return new Decimal(wholeFeet * INCHES_PER_FOOT + otherInches);
}
