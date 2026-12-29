import { Decimal } from 'decimal.js';

import { fractionDigits } from '../currencies/currency';

/**
 * Money is stored as an integer number of minor units (cents), because SQLite has no exact
 * decimal type. Every calculation is done here with Decimal: the operators of JavaScript use
 * floating point, where 0.1 + 0.2 is not 0.3.
 */
const AMOUNT_PATTERN = /^(-?)(\d+)(?:[.,](\d+))?$/;

/**
 * Converts the text typed by the user into minor units. The decimal separator can be a point or
 * a comma; thousands separators are not accepted because they would be ambiguous.
 *
 * @returns the minor units, or `null` if the text is not a valid amount in the currency
 */
export function parseAmount(text: string, currency: string): number | null {
  const match = AMOUNT_PATTERN.exec(text.trim());
  if (!match) {
    return null;
  }
  const [, sign, units, fraction = ''] = match;
  const digits = fractionDigits(currency);
  if (fraction.length > digits) {
    return null;
  }
  const minorUnits = new Decimal(`${units}.${fraction || 0}`).times(unitsPerMajor(currency));
  if (minorUnits.greaterThan(Number.MAX_SAFE_INTEGER)) {
    return null;
  }
  return sign ? negateAmount(minorUnits.toNumber()) : minorUnits.toNumber();
}

/** Text of an amount for an input field; `parseAmount` converts it back. */
export function toAmountText(minorUnits: number, currency: string): string {
  return new Decimal(minorUnits)
    .dividedBy(unitsPerMajor(currency))
    .toFixed(fractionDigits(currency));
}

/** Text of an amount for reading, with its currency and in the language of the device. */
export function formatAmount(minorUnits: number, currency: string): string {
  const digits = fractionDigits(currency);
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    // Given as text, the amount is formatted without becoming a floating point number.
  }).format(toAmountText(minorUnits, currency) as Intl.StringNumericLiteral);
}

/** Adds up amounts of the same currency. */
export function addAmounts(amounts: number[]): number {
  return amounts.reduce((sum, amount) => sum.plus(amount), new Decimal(0)).toNumber();
}

/** Subtracts the second amount from the first one, both in the same currency. */
export function subtractAmounts(amount: number, subtracted: number): number {
  return new Decimal(amount).minus(subtracted).toNumber();
}

/** Changes the sign of an amount. Zero never becomes negative. */
export function negateAmount(amount: number): number {
  return subtractAmounts(0, amount);
}

/** Part of a total as a proportion, 1 being all of it. Only to show it, not to calculate. */
export function proportion(part: number, total: number): number {
  return new Decimal(part).dividedBy(total).toNumber();
}

function unitsPerMajor(currency: string): Decimal {
  return new Decimal(10).pow(fractionDigits(currency));
}
