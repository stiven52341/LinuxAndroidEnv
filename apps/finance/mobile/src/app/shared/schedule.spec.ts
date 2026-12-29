import {
  Schedule,
  contains,
  halfMonthOf,
  intervalsIn,
  intervalsWithin,
  toSchedule,
} from './schedule';

function monthly(startDate: string, endDate: string): Schedule {
  return { startDate, endDate, repeatsMonthly: true };
}

describe('intervalsIn', () => {
  it('repeats the first half of every month', () => {
    const schedule = monthly('2026-01-01', '2026-01-15');

    expect(intervalsIn(schedule, '2026-01')).toEqual([{ start: '2026-01-01', end: '2026-01-15' }]);
    expect(intervalsIn(schedule, '2027-03')).toEqual([{ start: '2027-03-01', end: '2027-03-15' }]);
  });

  it('reaches the end of every month, whatever its length', () => {
    const fromJanuary = monthly('2026-01-16', '2026-01-31');
    const fromFebruary = monthly('2026-02-16', '2026-02-28');

    expect(intervalsIn(fromJanuary, '2026-02')[0].end).toBe('2026-02-28');
    expect(intervalsIn(fromJanuary, '2026-04')[0].end).toBe('2026-04-30');
    expect(intervalsIn(fromFebruary, '2026-03')[0].end).toBe('2026-03-31');
  });

  it('does not exist before its first day', () => {
    expect(intervalsIn(monthly('2026-02-01', '2026-02-15'), '2026-01')).toEqual([]);
  });

  it('includes both intervals that touch a month when they cross months', () => {
    const intervals = intervalsIn(monthly('2026-01-25', '2026-02-09'), '2026-02');

    expect(intervals).toEqual([
      { start: '2026-01-25', end: '2026-02-09' },
      { start: '2026-02-25', end: '2026-03-09' },
    ]);
  });

  it('happens once if it does not repeat', () => {
    const trip = { startDate: '2026-01-20', endDate: '2026-03-05', repeatsMonthly: false };

    expect(intervalsIn(trip, '2026-02')).toEqual([{ start: '2026-01-20', end: '2026-03-05' }]);
    expect(intervalsIn(trip, '2026-04')).toEqual([]);
  });
});

describe('halfMonthOf', () => {
  it('changes after the 15th', () => {
    expect(halfMonthOf('2026-01-15')).toEqual({ start: '2026-01-01', end: '2026-01-15' });
    expect(halfMonthOf('2026-01-16')).toEqual({ start: '2026-01-16', end: '2026-01-31' });
  });
});

describe('toSchedule', () => {
  it('accepts a single day and a whole month', () => {
    expect(() => toSchedule('2026-01-05', '2026-01-05', true)).not.toThrow();
    expect(() => toSchedule('2026-01-01', '2026-01-31', true)).not.toThrow();
  });

  it.each([
    ['a missing date', '2026-01-01', '', false, 'last day'],
    ['dates in the wrong order', '2026-01-15', '2026-01-01', false, 'before'],
    ['repetitions that overlap', '2026-01-01', '2026-02-01', true, 'more than a month'],
  ])('rejects %s', (_, start, end, repeats, message) => {
    expect(() => toSchedule(start, end, repeats)).toThrow(message);
  });
});

describe('intervalsWithin', () => {
  it('finds every repetition in a long range', () => {
    const intervals = intervalsWithin(monthly('2026-01-01', '2026-01-15'), {
      start: '2026-01-10',
      end: '2026-04-01',
    });

    expect(intervals.map(({ start }) => start)).toEqual([
      '2026-01-01',
      '2026-02-01',
      '2026-03-01',
      '2026-04-01',
    ]);
  });
});

describe('contains', () => {
  it('accepts the same days and rejects any day outside', () => {
    const days = { start: '2025-12-30', end: '2026-01-15' };

    expect(contains(days, days)).toBe(true);
    expect(contains(days, { start: '2026-01-01', end: '2026-01-16' })).toBe(false);
  });
});
