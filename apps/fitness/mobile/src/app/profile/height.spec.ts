import { parseHeight, toHeightText } from './height';

describe('height', () => {
  it('stores millimeters', () => {
    const text = { centimeters: '175.5', feet: '5', inches: '9' };

    expect(parseHeight(text, 'cm')).toBe(1755);
    expect(parseHeight(text, 'ft')).toBe(1753);
    expect(parseHeight({ ...text, inches: '' }, 'ft')).toBe(1524);
  });

  it('rejects what is not a height', () => {
    const text = { centimeters: 'tall', feet: '', inches: '9' };

    expect(parseHeight(text, 'cm')).toBeNull();
    expect(parseHeight(text, 'ft')).toBeNull();
    expect(parseHeight({ ...text, feet: '5', inches: '12' }, 'ft')).toBeNull();
  });

  it('fills the fields of both units', () => {
    expect(toHeightText(1753)).toEqual({ centimeters: '175.3', feet: '5', inches: '9' });
    // 5 ft 11.9 in is 6 ft, never 5 ft 12 in.
    expect(toHeightText(1826)).toEqual({ centimeters: '182.6', feet: '6', inches: '0' });
  });

  it('keeps a height in feet when it is shown again', () => {
    for (let inches = 48; inches < 90; inches++) {
      const text = {
        centimeters: '',
        feet: String(Math.floor(inches / 12)),
        inches: String(inches % 12),
      };

      expect(toHeightText(parseHeight(text, 'ft') as number)).toMatchObject({
        feet: text.feet,
        inches: text.inches,
      });
    }
  });
});
