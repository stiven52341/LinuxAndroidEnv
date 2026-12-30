import { formatWeight, formatWeightChange, parseWeight, toWeightText } from './weight';

describe('weight', () => {
  it('stores grams', () => {
    expect(parseWeight('80.5', 'kg')).toBe(80_500);
    expect(parseWeight('80,5', 'kg')).toBe(80_500);
    expect(parseWeight('180.5', 'lb')).toBe(81_873);
  });

  it.each(['', '0', '-1', 'abc', '1e2', '80.555'])('rejects "%s"', (text) => {
    expect(parseWeight(text, 'kg')).toBeNull();
  });

  it('shows every weight in pounds as it was typed', () => {
    for (let hundredths = 10_000; hundredths < 10_500; hundredths++) {
      const text = `${Math.floor(hundredths / 100)}.${String(hundredths % 100).padStart(2, '0')}`;
      const shown = toWeightText(parseWeight(text, 'lb') as number, 'lb');

      expect(Number(shown)).toBe(Number(text));
    }
  });

  it('formats weights and their changes', () => {
    expect(formatWeight(61_250, 'kg')).toBe('61.25 kg');
    expect(formatWeightChange(-2_300, 'kg')).toBe('−2.3 kg');
    expect(formatWeightChange(500, 'kg')).toBe('+0.5 kg');
    expect(formatWeightChange(0, 'kg')).toBe('0 kg');
  });
});
