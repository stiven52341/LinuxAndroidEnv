import { addDays, today } from '../shared/dates';
import { toWeighIn, withChanges } from './weigh-in';

describe('weigh-in', () => {
  it('is created from what the user types', () => {
    expect(toWeighIn('a', '2026-01-15', '80.5', 'kg')).toEqual({
      id: 'a',
      date: '2026-01-15',
      weight: 80_500,
    });
  });

  it.each([
    ['', '80', 'Choose the day'],
    [addDays(today(), 1), '80', 'future'],
    ['2026-01-15', '', 'weight'],
    ['2026-01-15', '8', 'weight'],
    ['2026-01-15', '800', 'weight'],
  ])('rejects "%s" with "%s"', (date, weight, message) => {
    expect(() => toWeighIn('a', date, weight, 'kg')).toThrow(message);
  });

  it('is compared with the one before', () => {
    const weighIns = [
      { id: 'a', date: '2026-01-15', weight: 82_000 },
      { id: 'b', date: '2026-02-15', weight: 80_500 },
    ];

    expect(withChanges(weighIns).map(({ change }) => change)).toEqual([null, -1_500]);
  });
});
