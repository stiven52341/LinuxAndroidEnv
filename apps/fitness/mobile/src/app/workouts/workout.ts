import { Decimal } from 'decimal.js';

import { Exercise } from '../exercises/exercise';
import { InvalidInputError, requireText } from '../shared/form-error';
import { today } from '../shared/dates';
import { DurationText, formatClock, formatDuration, parseDuration } from '../shared/duration';
import { formatNumber, parseDecimal } from '../shared/numbers';

const METERS_PER_KILOMETER = 1000;

/** Kind of exercise that the user can do. */
export type WorkoutType = 'run' | 'walk' | 'gym' | 'other';

/** Kinds of workout with their name and icon. */
export const WORKOUT_TYPES: readonly { type: WorkoutType; label: string; icon: string }[] = [
  { type: 'run', label: 'Run', icon: 'walk' },
  { type: 'gym', label: 'Gym', icon: 'barbell' },
  { type: 'walk', label: 'Walk', icon: 'footsteps' },
  { type: 'other', label: 'Other', icon: 'body' },
];

/** Kinds of workout whose distance the phone can measure. Their pace is also shown. */
export function hasMeasuredDistance(type: WorkoutType): boolean {
  return type === 'run' || type === 'walk';
}

/** Exercise done on a day. */
export interface Workout {
  id: string;
  type: WorkoutType;
  date: string;
  /** Duration in seconds. */
  duration: number;
  /** Distance in meters, if the user knows it. The gym has none. */
  distance: number | null;
  /** Routine that was followed, only in the gym. It is `null` once the routine is deleted. */
  routineId: string | null;
  /** Name that the routine had, so that the workout keeps it. */
  routineName: string | null;
  note: string;
  /** Exercises done, only in the gym. */
  exercises: Exercise[];
}

/** What the user types about a workout. */
export interface WorkoutDraft extends Omit<Workout, 'duration' | 'distance'> {
  durationText: DurationText;
  distanceText: string;
}

/** Workouts done on a day. */
export interface WorkoutDay {
  date: string;
  workouts: Workout[];
}

/** What was done in some workouts together. */
export interface WorkoutTotals {
  count: number;
  duration: number;
  distance: number;
}

/**
 * Checks what the user typed.
 *
 * @throws InvalidInputError if something is missing or impossible
 */
export function toWorkout({ durationText, distanceText, ...draft }: WorkoutDraft): Workout {
  requireText(draft.date, 'Choose the day');
  if (draft.date > today()) {
    throw new InvalidInputError('The day cannot be in the future');
  }
  const duration = parseDuration(durationText);
  if (duration === null) {
    throw new InvalidInputError('Check the duration');
  }
  const isGym = draft.type === 'gym';
  return {
    ...draft,
    duration,
    distance: isGym ? null : toDistance(distanceText),
    routineId: isGym ? draft.routineId : null,
    routineName: isGym ? draft.routineName : null,
    note: draft.note.trim(),
    exercises: isGym ? draft.exercises : [],
  };
}

/** Text of a distance for its field, in kilometers. */
export function toDistanceText(distance: number | null): string {
  return distance === null ? '' : toKilometers(distance).toFixed();
}

/** Name of a workout: the one of its routine or the one of its type. */
export function workoutTitle({ type, routineName }: Workout): string {
  return routineName ?? typeOf(type).label;
}

/** Icon of a kind of workout. */
export function workoutIcon(type: WorkoutType): string {
  return typeOf(type).icon;
}

/** Text with the figures of a workout, such as "27 min 30 s · 5 km · 5:30 /km". */
export function describeWorkout({ type, duration, distance, exercises }: Workout): string {
  const parts = [formatDuration(duration)];
  if (distance !== null) {
    parts.push(formatDistance(distance));
    if (hasMeasuredDistance(type)) {
      parts.push(formatPace(duration, distance));
    }
  }
  if (exercises.length > 0) {
    parts.push(`${exercises.length} ${exercises.length === 1 ? 'exercise' : 'exercises'}`);
  }
  return parts.join(' · ');
}

/** Text of a distance for reading. */
export function formatDistance(distance: number): string {
  return `${formatNumber(toKilometers(distance).toDecimalPlaces(2))} km`;
}

/** Groups workouts by their day, in the same order. */
export function groupByDay(workouts: Workout[]): WorkoutDay[] {
  const days = new Map<string, Workout[]>();
  for (const workout of workouts) {
    days.set(workout.date, [...(days.get(workout.date) ?? []), workout]);
  }
  return Array.from(days, ([date, items]) => ({ date, workouts: items }));
}

/** Adds up some workouts. */
export function totalsOf(workouts: Workout[]): WorkoutTotals {
  return workouts.reduce(
    (totals, { duration, distance }) => ({
      count: totals.count + 1,
      duration: totals.duration + duration,
      distance: totals.distance + (distance ?? 0),
    }),
    { count: 0, duration: 0, distance: 0 },
  );
}

function toDistance(text: string): number | null {
  if (!text) {
    return null;
  }
  const distance = parseDecimal(text)?.times(METERS_PER_KILOMETER).toNumber();
  if (!distance) {
    throw new InvalidInputError('Check the distance');
  }
  return distance;
}

function toKilometers(distance: number): Decimal {
  return new Decimal(distance).dividedBy(METERS_PER_KILOMETER);
}

/** Text of the time that each kilometer takes, such as "5:30 /km". */
export function formatPace(duration: number, distance: number): string {
  const pace = new Decimal(duration).dividedBy(toKilometers(distance)).round().toNumber();
  return `${formatClock(pace)} /km`;
}

function typeOf(type: WorkoutType) {
  return WORKOUT_TYPES.find((item) => item.type === type) ?? WORKOUT_TYPES[0];
}
