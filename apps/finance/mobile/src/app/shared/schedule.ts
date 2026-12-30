import { addMonths, firstDay, lastDay, monthOf, monthsBetween, occurrenceDate } from './dates';
import { InvalidInputError, requireText } from './form-error';

/** Range of days, both included. */
export interface Interval {
  start: string;
  end: string;
}

/** Days that something covers, once or every month. */
export interface Schedule {
  startDate: string;
  endDate: string;
  /** Whether the same days of the following months are covered too. */
  repeatsMonthly: boolean;
}

/** Usual intervals of a month, offered as shortcuts. */
export interface IntervalPreset {
  label: string;
  interval: Interval;
}

const HALF_MONTH_DAY = 15;

/** Shortcuts for the intervals of a month: each half and the whole month. */
export function intervalPresets(month: string): IntervalPreset[] {
  const start = firstDay(month);
  const end = lastDay(month);
  return [
    { label: '1 – 15', interval: { start, end: `${month}-${HALF_MONTH_DAY}` } },
    { label: '16 – end', interval: { start: `${month}-${HALF_MONTH_DAY + 1}`, end } },
    { label: 'Whole month', interval: { start, end } },
  ];
}

/** Half of the month that contains a day. */
export function halfMonthOf(date: string): Interval {
  const [firstHalf, secondHalf] = intervalPresets(monthOf(date));
  return isWithin(date, firstHalf.interval) ? firstHalf.interval : secondHalf.interval;
}

/** Month that contains a day. */
export function monthIntervalOf(date: string): Interval {
  return { start: firstDay(monthOf(date)), end: lastDay(monthOf(date)) };
}

/** Tells whether an interval contains a day. */
export function isWithin(date: string, { start, end }: Interval): boolean {
  return start <= date && date <= end;
}

/** Tells whether all the days of an interval are inside another one. */
export function contains(outer: Interval, inner: Interval): boolean {
  return outer.start <= inner.start && inner.end <= outer.end;
}

/** Intervals of a schedule that share any day with some days, in order. */
export function intervalsWithin(schedule: Schedule, days: Interval): Interval[] {
  const startMonth = monthOf(schedule.startDate);
  // An interval can start in a month and end in the next one, so the previous one counts too.
  const first = Math.max(0, monthsBetween(startMonth, monthOf(days.start)) - 1);
  const last = schedule.repeatsMonthly ? monthsBetween(startMonth, monthOf(days.end)) : 0;
  const intervals: Interval[] = [];
  for (let months = schedule.repeatsMonthly ? first : 0; months <= last; months++) {
    const interval = repeatInterval(schedule, months);
    if (interval.start <= days.end && interval.end >= days.start) {
      intervals.push(interval);
    }
  }
  return intervals;
}

/** Tells whether a schedule covers a day. */
export function covers(schedule: Schedule, date: string): boolean {
  return intervalsWithin(schedule, { start: date, end: date }).length > 0;
}

/** Intervals of a schedule that have any day in a month, in order. */
export function intervalsIn(schedule: Schedule, month: string): Interval[] {
  return intervalsWithin(schedule, { start: firstDay(month), end: lastDay(month) });
}

/**
 * Checks the dates typed by the user.
 *
 * @throws InvalidInputError if a date is missing or the interval is not possible
 */
export function toSchedule(start: string, end: string, repeatsMonthly: boolean): Schedule {
  const startDate = requireText(start, 'Choose the first day');
  const endDate = requireText(end, 'Choose the last day');
  if (endDate < startDate) {
    throw new InvalidInputError('The last day cannot be before the first day');
  }
  if (repeatsMonthly && endDate >= occurrenceDate(startDate, 'monthly', 1)) {
    throw new InvalidInputError('Days that repeat every month cannot last more than a month');
  }
  return { startDate, endDate, repeatsMonthly };
}

function repeatInterval({ startDate, endDate }: Schedule, months: number): Interval {
  const endMonth = monthOf(endDate);
  // Ending on the last day of a month means "until the end", also in longer months.
  const end =
    endDate === lastDay(endMonth)
      ? lastDay(addMonths(endMonth, months))
      : occurrenceDate(endDate, 'monthly', months);
  return { start: occurrenceDate(startDate, 'monthly', months), end };
}
