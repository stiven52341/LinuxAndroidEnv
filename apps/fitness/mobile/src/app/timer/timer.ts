import { today } from '../shared/dates';
import { WorkoutType } from '../workouts/workout';

const MILLISECONDS_PER_SECOND = 1000;

/**
 * Workout in progress. It stores moments instead of counting, so it is right even if the phone
 * sleeps or Android closes the app.
 */
export interface Timer {
  type: WorkoutType;
  routineId: string | null;
  /** Day when it started. */
  date: string;
  /** Milliseconds counted before the last pause. */
  elapsed: number;
  /** Moment of the last start in milliseconds, or `null` if it is paused. */
  runningSince: number | null;
  /** Ids of the exercises of the routine already done. */
  doneExercises: string[];
}

/** Timer that starts now. */
export function startTimer(type: WorkoutType, routineId: string | null, now: Date): Timer {
  return {
    type,
    routineId,
    date: today(now),
    elapsed: 0,
    runningSince: now.getTime(),
    doneExercises: [],
  };
}

/** Whole seconds counted until now. */
export function elapsedSeconds(timer: Timer, now: Date): number {
  return Math.floor(elapsedMilliseconds(timer, now) / MILLISECONDS_PER_SECOND);
}

/** Stops counting. Nothing changes if it is already paused. */
export function pauseTimer(timer: Timer, now: Date): Timer {
  return { ...timer, elapsed: elapsedMilliseconds(timer, now), runningSince: null };
}

/** Continues counting. Nothing changes if it is not paused. */
export function resumeTimer(timer: Timer, now: Date): Timer {
  return { ...timer, runningSince: timer.runningSince ?? now.getTime() };
}

/** Marks an exercise as done, or as not done if it was. */
export function toggleExercise(timer: Timer, id: string): Timer {
  const { doneExercises } = timer;
  return {
    ...timer,
    doneExercises: doneExercises.includes(id)
      ? doneExercises.filter((done) => done !== id)
      : [...doneExercises, id],
  };
}

function elapsedMilliseconds({ elapsed, runningSince }: Timer, now: Date): number {
  // The clock of the phone can be set back while the timer runs.
  return elapsed + (runningSince === null ? 0 : Math.max(0, now.getTime() - runningSince));
}
