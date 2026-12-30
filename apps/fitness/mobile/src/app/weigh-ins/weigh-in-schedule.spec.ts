import { isWeighInDue, nextWeighIns } from './weigh-in-schedule';

describe('weigh-in schedule', () => {
  it('repeats with the chosen frequency', () => {
    expect(nextWeighIns('2026-01-31', 'monthly', 3)).toEqual([
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
    ]);
    expect(nextWeighIns('2026-01-31', 'biweekly', 2)).toEqual(['2026-02-14', '2026-02-28']);
    expect(nextWeighIns('2026-01-31', 'weekly', 1)).toEqual(['2026-02-07']);
    expect(nextWeighIns('2026-01-31', 'never', 3)).toEqual([]);
  });

  it('is due from the day it is expected', () => {
    expect(isWeighInDue('2026-01-15', 'monthly', '2026-02-14')).toBe(false);
    expect(isWeighInDue('2026-01-15', 'monthly', '2026-02-15')).toBe(true);
    expect(isWeighInDue('2020-01-15', 'never', '2026-02-15')).toBe(false);
  });
});
