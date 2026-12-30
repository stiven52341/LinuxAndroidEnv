import { Exercise } from '../exercises/exercise';

/** Exercises that the user plans to do together. */
export interface Routine {
  id: string;
  name: string;
  /** Days of the week when it is planned, from 1 (Monday) to 7 (Sunday). It can have none. */
  weekdays: number[];
  exercises: Exercise[];
}

/** 2024 started on a Monday, so its first week gives the names of the days. */
const FIRST_WEEK = '2024-01-0';
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

/** Days of the week with their names in the language of the device. */
export function namedWeekdays(style: 'short' | 'long'): { weekday: number; name: string }[] {
  const format = new Intl.DateTimeFormat(undefined, { weekday: style, timeZone: 'UTC' });
  return WEEKDAYS.map((weekday) => ({
    weekday,
    name: format.format(new Date(`${FIRST_WEEK}${weekday}`)),
  }));
}

/** Text with the days of a routine, such as "Mon, Thu". */
export function describeWeekdays(weekdays: number[]): string {
  if (weekdays.length === 0) {
    return 'Any day';
  }
  if (weekdays.length === WEEKDAYS.length) {
    return 'Every day';
  }
  return namedWeekdays('short')
    .filter(({ weekday }) => weekdays.includes(weekday))
    .map(({ name }) => name)
    .join(', ');
}
