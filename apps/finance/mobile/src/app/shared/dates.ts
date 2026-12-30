/**
 * Dates are calendar days written as `YYYY-MM-DD` and months as `YYYY-MM`, with no time zone, so
 * a transaction stays on its day when the user travels.
 */
const DAYS_PER_WEEK = 7;
const MILLISECONDS_PER_DAY = 86_400_000;
const MONTHS_PER_YEAR = 12;
const MONTH_LENGTH = 'YYYY-MM'.length;

/** How often a recurring transaction repeats. */
export type Frequency = 'weekly' | 'monthly' | 'yearly';

/** Current day on the device. */
export function today(now: Date = new Date()): string {
  return formatDay(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Month that contains a day. */
export function monthOf(date: string): string {
  return date.slice(0, MONTH_LENGTH);
}

/** First day of a month. */
export function firstDay(month: string): string {
  return `${month}-01`;
}

/** Day that is `count` days after another one. */
export function addDays(date: string, count: number): string {
  const [year, monthNumber, day] = date.split('-').map(Number);
  return formatUtc(new Date(Date.UTC(year, monthNumber - 1, day + count)));
}

/** Number of days from one day to another; negative if the second one is earlier. */
export function daysBetween(from: string, to: string): number {
  // Dates without a time are read as UTC, where every day has the same length.
  return (Date.parse(to) - Date.parse(from)) / MILLISECONDS_PER_DAY;
}

/** Last day of a month. */
export function lastDay(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return formatUtc(new Date(Date.UTC(year, monthNumber, 0)));
}

/** Number of months from one month to another; negative if the second one is earlier. */
export function monthsBetween(from: string, to: string): number {
  const [fromYear, fromMonth] = from.split('-').map(Number);
  const [toYear, toMonth] = to.split('-').map(Number);
  return (toYear - fromYear) * MONTHS_PER_YEAR + toMonth - fromMonth;
}

/** Month that is `count` months after another one, or before it if negative. */
export function addMonths(month: string, count: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return monthOf(formatUtc(new Date(Date.UTC(year, monthNumber - 1 + count, 1))));
}

/** Name of a month in the language of the device. */
export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(firstDay(month)));
}

/** Text of a day, with its weekday, in the language of the device. */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(date));
}

/** Short text of a day, such as "Jan 20", in the language of the device. */
export function formatShortDate(date: string): string {
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(date));
}

/**
 * Text of the days between two dates, such as "Jan 1 – 15", in the language of the device. The year
 * is only included if asked.
 */
export function formatDateRange(start: string, end: string, year?: 'numeric'): string {
  return new Intl.DateTimeFormat(undefined, {
    day: 'numeric',
    month: 'short',
    year,
    timeZone: 'UTC',
  }).formatRange(new Date(start), new Date(end));
}

/**
 * Day of one occurrence of something that repeats. It is always calculated from the start, so a
 * monthly repetition that starts on the 31st uses the last day of shorter months and then
 * returns to the 31st.
 */
export function occurrenceDate(start: string, frequency: Frequency, index: number): string {
  if (frequency === 'weekly') {
    return addDays(start, index * DAYS_PER_WEEK);
  }
  const [year, monthNumber, day] = start.split('-').map(Number);
  const months = frequency === 'monthly' ? index : index * MONTHS_PER_YEAR;
  const lastDay = new Date(Date.UTC(year, monthNumber + months, 0));
  lastDay.setUTCDate(Math.min(day, lastDay.getUTCDate()));
  return formatUtc(lastDay);
}

function formatUtc(date: Date): string {
  return formatDay(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

function formatDay(year: number, monthIndex: number, day: number): string {
  return [
    String(year).padStart(4, '0'),
    String(monthIndex + 1).padStart(2, '0'),
    String(day).padStart(2, '0'),
  ].join('-');
}
