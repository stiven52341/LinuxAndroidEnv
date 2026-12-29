import { formatAmount, parseAmount, toAmountText } from './money';

describe('parseAmount', () => {
  it.each([
    ['12.34', 'EUR', 1234],
    ['12,3', 'EUR', 1230],
    [' 7 ', 'EUR', 700],
    ['-0.05', 'EUR', -5],
    ['0', 'EUR', 0],
    ['-0', 'EUR', 0],
    ['1500', 'JPY', 1500],
    ['1.234', 'KWD', 1234],
    // 1.10 * 100 and similar products are not exact with floating point.
    ['1.10', 'EUR', 110],
    ['4.35', 'EUR', 435],
  ])('reads "%s" in %s', (text, currency, expected) => {
    expect(parseAmount(text, currency)).toBe(expected);
  });

  it.each([
    ['', 'EUR'],
    ['abc', 'EUR'],
    ['1.234', 'EUR'],
    ['1.234,50', 'EUR'],
    ['5.5', 'JPY'],
    ['.', 'EUR'],
    ['99999999999999999999', 'EUR'],
  ])('rejects "%s" in %s', (text, currency) => {
    expect(parseAmount(text, currency)).toBeNull();
  });
});

describe('toAmountText', () => {
  it('is read back as the same amount', () => {
    for (const amount of [0, 1, -5, 110, 123456789]) {
      expect(parseAmount(toAmountText(amount, 'EUR'), 'EUR')).toBe(amount);
    }
  });
});

describe('formatAmount', () => {
  it('places the decimals according to the currency', () => {
    expect(formatAmount(1234, 'EUR')).toMatch(/12[.,]34/);
    expect(formatAmount(1234, 'JPY')).toMatch(/1[.,\s]?234/);
  });
});
