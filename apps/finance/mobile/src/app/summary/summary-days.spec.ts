import { anchorOf, daysAround, describeDays, isSummaryMode, stepDays } from './summary-days';

const FEBRUARY_END = { start: '2026-02-16', end: '2026-02-28' };

describe('daysAround', () => {
  it('finds the half month or the month of a day', () => {
    expect(daysAround('2026-02-20', 'half')).toEqual(FEBRUARY_END);
    expect(daysAround('2026-02-20', 'month')).toEqual({ start: '2026-02-01', end: '2026-02-28' });
  });
});

describe('stepDays', () => {
  it('goes through every half month', () => {
    const next = stepDays(FEBRUARY_END, 'half', 1);

    expect(next).toEqual({ start: '2026-03-01', end: '2026-03-15' });
    expect(stepDays(next, 'half', -1)).toEqual(FEBRUARY_END);
  });

  it('crosses years', () => {
    const january = { start: '2026-01-01', end: '2026-01-31' };

    expect(stepDays(january, 'month', -1)).toEqual({ start: '2025-12-01', end: '2025-12-31' });
  });
});

describe('anchorOf', () => {
  it('is today only if it is shown', () => {
    expect(anchorOf(FEBRUARY_END, '2026-02-20')).toBe('2026-02-20');
    expect(anchorOf(FEBRUARY_END, '2026-05-20')).toBe('2026-02-16');
  });
});

describe('describeDays', () => {
  it('includes the year', () => {
    expect(describeDays(FEBRUARY_END, 'half')).toMatch(/16.*28.*2026/);
    expect(describeDays(FEBRUARY_END, 'month')).toContain('2026');
  });
});

describe('isSummaryMode', () => {
  it('rejects anything that is not a mode', () => {
    expect(['half', 'month', 'dates', 'week', null].map(isSummaryMode)).toEqual([
      true,
      true,
      true,
      false,
      false,
    ]);
  });
});
