/**
 * Dates are calendar days written as `YYYY-MM-DD` and months as `YYYY-MM`, with no time zone, so
 * a workout stays on its day when the user travels.
 */
const DAYS_PER_WEEK = 7;
const MILLISECONDS_PER_DAY = 86_400_000;
const MONTH_LENGTH = 'YYYY-MM'.length;

/** Current day on the device. */
export function today(now: Date = new Date()): string {
  return formatDay(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Month that contains a day. */
export function monthOf(date: string): string {
  return date.slice(0, MONTH_LENGTH);
}

/** Day that is `count` days after another one, or before it if negative. */
export function addDays(date: string, count: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return formatUtc(new Date(Date.UTC(year, month - 1, day + count)));
}

/** Number of days from one day to another; negative if the second one is earlier. */
export function daysBetween(from: string, to: string): number {
  // Dates without a time are read as UTC, where every day has the same length.
  return (Date.parse(to) - Date.parse(from)) / MILLISECONDS_PER_DAY;
}

/** Month that is `count` months after another one, or before it if negative. */
export function addMonths(month: string, count: number): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return monthOf(formatUtc(new Date(Date.UTC(year, monthNumber - 1 + count, 1))));
}

/** Same day some months later, or the last day of that month if it is shorter. */
export function addMonthsToDay(date: string, count: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + count, 0));
  lastDay.setUTCDate(Math.min(day, lastDay.getUTCDate()));
  return formatUtc(lastDay);
}

/** Day of the week, from 1 (Monday) to 7 (Sunday). */
export function weekdayOf(date: string): number {
  return new Date(date).getUTCDay() || DAYS_PER_WEEK;
}

/** Monday of the week of a day. */
export function startOfWeek(date: string): string {
  return addDays(date, 1 - weekdayOf(date));
}

/** Full years from a day of birth to another day. */
export function ageOn(date: string, birthDate: string): number {
  const [year, monthAndDay] = splitYear(date);
  const [birthYear, birthMonthAndDay] = splitYear(birthDate);
  return year - birthYear - (monthAndDay < birthMonthAndDay ? 1 : 0);
}

/** Name of a month in the language of the device. */
export function formatMonth(month: string): string {
  return format(`${month}-01`, { month: 'long', year: 'numeric' });
}

/** Text of a day, with its weekday, in the language of the device. */
export function formatDate(date: string): string {
  return format(date, { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Short text of a day, such as "Jan 20, 2026", in the language of the device. */
export function formatShortDate(date: string): string {
  return format(date, { day: 'numeric', month: 'short', year: 'numeric' });
}

function format(date: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(undefined, { ...options, timeZone: 'UTC' }).format(new Date(date));
}

function splitYear(date: string): [number, string] {
  const [year, month, day] = date.split('-');
  return [Number(year), `${month}-${day}`];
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
