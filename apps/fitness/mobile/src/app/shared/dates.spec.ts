import {
  addDays,
  addMonths,
  addMonthsToDay,
  ageOn,
  daysBetween,
  startOfWeek,
  today,
  weekdayOf,
} from './dates';

describe('dates', () => {
  it('gives the day of the device', () => {
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('moves between days and months across years', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2026-01', -1)).toBe('2025-12');
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1);
  });

  it.each([
    ['2026-01-15', 1, '2026-02-15'],
    ['2026-01-31', 1, '2026-02-28'],
    ['2026-01-31', 2, '2026-03-31'],
    ['2026-12-31', 2, '2027-02-28'],
  ])('moves %s by %i months to %s', (date, months, expected) => {
    expect(addMonthsToDay(date, months)).toBe(expected);
  });

  it('starts the week on Monday', () => {
    expect(weekdayOf('2026-12-28')).toBe(1);
    expect(weekdayOf('2027-01-03')).toBe(7);
    expect(startOfWeek('2026-12-28')).toBe('2026-12-28');
    expect(startOfWeek('2027-01-03')).toBe('2026-12-28');
  });

  it('counts the age in full years', () => {
    expect(ageOn('2026-05-09', '2000-05-10')).toBe(25);
    expect(ageOn('2026-05-10', '2000-05-10')).toBe(26);
  });
});
