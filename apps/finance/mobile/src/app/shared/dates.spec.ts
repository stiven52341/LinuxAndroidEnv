import { addMonths, formatDate, occurrenceDate, today } from './dates';

describe('today', () => {
  it('uses the calendar day of the device', () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('formatDate', () => {
  it('does not move the day in any time zone', () => {
    expect(formatDate('2026-03-01')).toContain('1');
    expect(formatDate('2026-03-01')).not.toMatch(/28|2\b/);
  });
});

describe('addMonths', () => {
  it('crosses years in both directions', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
  });
});

describe('occurrenceDate', () => {
  it('repeats weekly across months', () => {
    expect(occurrenceDate('2026-01-28', 'weekly', 1)).toBe('2026-02-04');
  });

  it('uses the last day of shorter months and then recovers the original day', () => {
    const dates = [0, 1, 2, 3].map((index) => occurrenceDate('2026-01-31', 'monthly', index));
    expect(dates).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  });

  it('moves a leap day to February 28 in common years', () => {
    expect(occurrenceDate('2028-02-29', 'yearly', 1)).toBe('2029-02-28');
    expect(occurrenceDate('2028-02-29', 'yearly', 4)).toBe('2032-02-29');
  });
});
