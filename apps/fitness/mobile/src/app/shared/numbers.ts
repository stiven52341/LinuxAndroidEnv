import { Decimal } from 'decimal.js';

/** Up to two decimals, enough for plates of 1.25 kg. The separator can be a point or a comma. */
const DECIMAL_PATTERN = /^\d+(?:[.,]\d{1,2})?$/;
const INTEGER_PATTERN = /^\d{1,6}$/;

/** Reads a number that is not negative, or `null` if the text is not one. */
export function parseDecimal(text: string): Decimal | null {
  const trimmed = text.trim();
  return DECIMAL_PATTERN.test(trimmed) ? new Decimal(trimmed.replace(',', '.')) : null;
}

/** Reads a whole number that is not negative, or `null` if the text is not one. */
export function parseInteger(text: string): number | null {
  const trimmed = text.trim();
  return INTEGER_PATTERN.test(trimmed) ? Number(trimmed) : null;
}

/** Text of an exact number in the language of the device, with at most two decimals. */
export function formatNumber(value: Decimal | number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(
    // Given as text, it is formatted without becoming a floating point number.
    new Decimal(value).toFixed() as Intl.StringNumericLiteral,
  );
}
