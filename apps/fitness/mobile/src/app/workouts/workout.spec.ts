import { LEGS, run } from '../../testing/fixtures';
import { addDays, today } from '../shared/dates';
import { toDurationText } from '../shared/duration';
import {
  WorkoutDraft,
  describeWorkout,
  groupByDay,
  toDistanceText,
  toWorkout,
  totalsOf,
  workoutTitle,
} from './workout';

/** What the form has for the run of the fixtures. */
function draft(changes: Partial<WorkoutDraft> = {}): WorkoutDraft {
  const { duration, distance, ...rest } = run({ id: 'run' });
  return {
    ...rest,
    durationText: toDurationText(duration),
    distanceText: toDistanceText(distance),
    ...changes,
  };
}

describe('workout', () => {
  it('is created from what the user types', () => {
    expect(toWorkout(draft({ note: ' Rain ' }))).toEqual(run({ id: 'run', note: 'Rain' }));
    expect(toWorkout(draft({ distanceText: '' })).distance).toBeNull();
    expect(toWorkout(draft({ distanceText: '5,25' })).distance).toBe(5_250);
  });

  it('only keeps what its type has', () => {
    const routine = { routineId: LEGS.id, routineName: LEGS.name, exercises: LEGS.exercises };

    expect(toWorkout(draft({ type: 'gym', ...routine }))).toMatchObject({
      ...routine,
      distance: null,
    });
    expect(toWorkout(draft(routine))).toMatchObject({
      routineId: null,
      routineName: null,
      exercises: [],
    });
  });

  it.each<[Partial<WorkoutDraft>, string]>([
    [{ date: '' }, 'Choose the day'],
    [{ date: addDays(today(), 1) }, 'future'],
    [{ durationText: { hours: '', minutes: '', seconds: '' } }, 'duration'],
    [{ distanceText: '0' }, 'distance'],
    [{ distanceText: 'far' }, 'distance'],
  ])('rejects %o', (changes, message) => {
    expect(() => toWorkout(draft(changes))).toThrow(message);
  });

  it('is described with its figures', () => {
    expect(describeWorkout(run())).toBe('27 min 30 s · 5 km · 5:30 /km');
    expect(describeWorkout(run({ type: 'other' }))).toBe('27 min 30 s · 5 km');
    expect(describeWorkout(run({ type: 'gym', distance: null, exercises: LEGS.exercises }))).toBe(
      '27 min 30 s · 2 exercises',
    );
  });

  it('is named after its routine', () => {
    expect(workoutTitle(run())).toBe('Run');
    expect(workoutTitle(run({ type: 'gym', routineName: 'Legs' }))).toBe('Legs');
  });

  it('is grouped by day and added up', () => {
    const workouts = [run(), run({ date: '2026-03-14', distance: null })];

    expect(groupByDay(workouts).map(({ date }) => date)).toEqual(['2026-03-15', '2026-03-14']);
    expect(totalsOf(workouts)).toEqual({ count: 2, duration: 3_300, distance: 5_000 });
  });
});
