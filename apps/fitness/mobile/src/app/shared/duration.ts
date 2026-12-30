import { parseInteger } from './numbers';

/** Durations are stored as whole seconds. */
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const MAX_HOURS = 23;
const MAX_MINUTES_OR_SECONDS = 59;

/** What the user types in the fields of a duration. An empty field is zero. */
export interface DurationText {
  hours: string;
  minutes: string;
  seconds: string;
}

/** Converts what the user typed into seconds, or `null` if it is not a duration of a day at most. */
export function parseDuration({ hours, minutes, seconds }: DurationText): number | null {
  const hour = parsePart(hours, MAX_HOURS);
  const minute = parsePart(minutes, MAX_MINUTES_OR_SECONDS);
  const second = parsePart(seconds, MAX_MINUTES_OR_SECONDS);
  if (hour === null || minute === null || second === null) {
    return null;
  }
  return hour * SECONDS_PER_HOUR + minute * SECONDS_PER_MINUTE + second || null;
}

/** Text of a duration for its fields; `parseDuration` converts it back. */
export function toDurationText(duration: number): DurationText {
  const { hours, minutes, seconds } = split(duration);
  return { hours: String(hours), minutes: String(minutes), seconds: String(seconds) };
}

/** Text of a duration as a clock, such as "5:07" or "1:05:07". */
export function formatClock(duration: number): string {
  const { hours, minutes, seconds } = split(duration);
  const parts = hours > 0 ? [hours, twoDigits(minutes)] : [minutes];
  return [...parts, twoDigits(seconds)].join(':');
}

/** Text of a duration for reading, such as "1 h 5 min". Seconds are left out after an hour. */
export function formatDuration(duration: number): string {
  const { hours, minutes, seconds } = split(duration);
  const parts = [
    hours > 0 && `${hours} h`,
    minutes > 0 && `${minutes} min`,
    hours === 0 && seconds > 0 && `${seconds} s`,
  ].filter(Boolean);
  return parts.join(' ') || '0 min';
}

function parsePart(text: string, maximum: number): number | null {
  const value = parseInteger(text || '0');
  return value !== null && value <= maximum ? value : null;
}

function split(duration: number): { hours: number; minutes: number; seconds: number } {
  return {
    hours: Math.floor(duration / SECONDS_PER_HOUR),
    minutes: Math.floor((duration % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE),
    seconds: duration % SECONDS_PER_MINUTE,
  };
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}
