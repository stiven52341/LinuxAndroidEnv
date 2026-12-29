/**
 * Money is always an integer number of minor units (cents), because neither SQLite nor
 * JavaScript have an exact decimal type.
 */
const AMOUNT_PATTERN = /^(-?)(\d+)(?:[.,](\d+))?$/;

/** Number of decimal digits a currency uses. */
export function fractionDigits(currency: string): number {
  const options = new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions();
  return options.maximumFractionDigits ?? 0;
}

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
  const minorUnits = Number(units + fraction.padEnd(digits, '0'));
  if (!Number.isSafeInteger(minorUnits)) {
    return null;
  }
  return sign && minorUnits !== 0 ? -minorUnits : minorUnits;
}

/** Text of an amount for an input field; `parseAmount` converts it back. */
export function toAmountText(minorUnits: number, currency: string): string {
  const digits = fractionDigits(currency);
  return (minorUnits / 10 ** digits).toFixed(digits);
}

/** Text of an amount for reading, with its currency and in the language of the device. */
export function formatAmount(minorUnits: number, currency: string): string {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(
    minorUnits / 10 ** fractionDigits(currency),
  );
}
