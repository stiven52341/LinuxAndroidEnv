import {
  addAmounts,
  formatAmount,
  negateAmount,
  parseAmount,
  proportion,
  subtractAmounts,
  toAmountText,
} from './money';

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
    for (const amount of [0, 1, -5, 110, 123456789, Number.MAX_SAFE_INTEGER]) {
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

describe('calculations', () => {
  const amount = (text: string) => parseAmount(text, 'EUR') as number;

  it('adds 0.1 and 0.2 exactly', () => {
    expect(toAmountText(addAmounts([amount('0.1'), amount('0.2')]), 'EUR')).toBe('0.30');
  });

  it('subtracts exactly', () => {
    expect(toAmountText(subtractAmounts(amount('0.3'), amount('0.1')), 'EUR')).toBe('0.20');
    expect(toAmountText(subtractAmounts(amount('1'), amount('0.9')), 'EUR')).toBe('0.10');
  });

  it('does not accumulate errors', () => {
    expect(addAmounts(Array<number>(1_000).fill(amount('0.1')))).toBe(amount('100'));
    expect(addAmounts([])).toBe(0);
  });

  it('formats the largest amount without losing a cent', () => {
    expect(formatAmount(Number.MAX_SAFE_INTEGER, 'EUR').replace(/\D/g, '')).toBe(
      String(Number.MAX_SAFE_INTEGER),
    );
  });

  it('never returns a negative zero', () => {
    expect(Object.is(negateAmount(0), 0)).toBe(true);
    expect(negateAmount(5)).toBe(-5);
  });

  it('calculates proportions', () => {
    expect(proportion(1, 4)).toBe(0.25);
  });
});
