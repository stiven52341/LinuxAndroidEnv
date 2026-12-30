import { addDays, formatDateRange, formatMonth, monthOf } from '../shared/dates';
import { Interval, halfMonthOf, isWithin, monthIntervalOf } from '../shared/schedule';

/** Lengths of time with a previous and a next one. */
export type SteppedMode = 'half' | 'month';

/** How the user chooses the days of the summary. */
export type SummaryMode = SteppedMode | 'dates';

/** Tells whether a text is one of the modes. */
export function isSummaryMode(text: string | null): text is SummaryMode {
  return text === 'half' || text === 'month' || text === 'dates';
}

/** Half month or month that contains a day. */
export function daysAround(date: string, mode: SteppedMode): Interval {
  return mode === 'half' ? halfMonthOf(date) : monthIntervalOf(date);
}

/** Half month or month right before or after some days. */
export function stepDays({ start, end }: Interval, mode: SteppedMode, step: 1 | -1): Interval {
  return daysAround(step === 1 ? addDays(end, 1) : addDays(start, -1), mode);
}

/** Day that stays visible when the mode changes: today if it is shown, or else the first one. */
export function anchorOf(days: Interval, today: string): string {
  return isWithin(today, days) ? today : days.start;
}

/** Text of a half month or a month, with its year. */
export function describeDays({ start, end }: Interval, mode: SteppedMode): string {
  return mode === 'month' ? formatMonth(monthOf(start)) : formatDateRange(start, end, 'numeric');
}
