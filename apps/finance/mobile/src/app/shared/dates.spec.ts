import {
  addDays,
  addMonths,
  daysBetween,
  formatDate,
  formatDateRange,
  formatShortDate,
  lastDay,
  monthsBetween,
  occurrenceDate,
  today,
} from './dates';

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

describe('lastDay', () => {
  it('knows the length of each month', () => {
    expect(['2026-02', '2028-02', '2026-12'].map(lastDay)).toEqual([
      '2026-02-28',
      '2028-02-29',
      '2026-12-31',
    ]);
  });
});

describe('monthsBetween', () => {
  it('counts across years in both directions', () => {
    expect(monthsBetween('2025-11', '2026-02')).toBe(3);
    expect(monthsBetween('2026-02', '2025-11')).toBe(-3);
  });
});

describe('formatShortDate', () => {
  it('shows the day', () => {
    expect(formatShortDate('2026-01-20')).toMatch(/20/);
  });
});

describe('formatDateRange', () => {
  it('shows both days', () => {
    expect(formatDateRange('2026-01-01', '2026-01-15')).toMatch(/1.*15/);
  });
});

describe('addDays', () => {
  it('crosses months and years', () => {
    expect(addDays('2025-12-31', 1)).toBe('2026-01-01');
  });
});

describe('daysBetween', () => {
  it('counts days across months, years and clock changes', () => {
    expect(daysBetween('2026-12-29', '2027-01-02')).toBe(4);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-01-02', '2026-01-01')).toBe(-1);
  });
});
