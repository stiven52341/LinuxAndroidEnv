import {
  addMonths,
  firstDay,
  lastDay,
  monthOf,
  monthsBetween,
  occurrenceDate,
} from '../shared/dates';
import { InvalidInputError, requireText } from '../shared/form-error';

/** Days a budget covers, both included. */
export interface BudgetInterval {
  start: string;
  end: string;
}

/** When a budget applies. */
export interface BudgetSchedule {
  startDate: string;
  endDate: string;
  /** Whether the same days of the following months are covered too. */
  repeatsMonthly: boolean;
}

/** Usual intervals of a month, offered as shortcuts. */
export interface IntervalPreset {
  label: string;
  interval: BudgetInterval;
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
export function halfMonthOf(date: string): BudgetInterval {
  const [firstHalf, secondHalf] = intervalPresets(monthOf(date));
  return isWithin(date, firstHalf.interval) ? firstHalf.interval : secondHalf.interval;
}

/** Tells whether an interval contains a day. */
export function isWithin(date: string, { start, end }: BudgetInterval): boolean {
  return start <= date && date <= end;
}

/** Intervals of a budget that have any day in a month, in order. */
export function intervalsIn(schedule: BudgetSchedule, month: string): BudgetInterval[] {
  const offset = monthsBetween(monthOf(schedule.startDate), month);
  // An interval can start in a month and end in the next one, so the previous one counts too.
  const repetitions = schedule.repeatsMonthly
    ? [offset - 1, offset].filter((repetition) => repetition >= 0)
    : [0];
  return repetitions
    .map((repetition) => repeatInterval(schedule, repetition))
    .filter(({ start, end }) => start <= lastDay(month) && end >= firstDay(month));
}

/**
 * Checks the dates typed by the user.
 *
 * @throws InvalidInputError if a date is missing or the interval is not possible
 */
export function toSchedule(start: string, end: string, repeatsMonthly: boolean): BudgetSchedule {
  const startDate = requireText(start, 'Choose the first day');
  const endDate = requireText(end, 'Choose the last day');
  if (endDate < startDate) {
    throw new InvalidInputError('The last day cannot be before the first day');
  }
  if (repeatsMonthly && endDate >= occurrenceDate(startDate, 'monthly', 1)) {
    throw new InvalidInputError('A budget that repeats every month cannot last more than a month');
  }
  return { startDate, endDate, repeatsMonthly };
}

function repeatInterval({ startDate, endDate }: BudgetSchedule, months: number): BudgetInterval {
  const endMonth = monthOf(endDate);
  // Ending on the last day of a month means "until the end", also in longer months.
  const end =
    endDate === lastDay(endMonth)
      ? lastDay(addMonths(endMonth, months))
      : occurrenceDate(endDate, 'monthly', months);
  return { start: occurrenceDate(startDate, 'monthly', months), end };
}
