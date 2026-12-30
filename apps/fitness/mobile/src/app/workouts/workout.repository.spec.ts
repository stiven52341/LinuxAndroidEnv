import { TestBed } from '@angular/core/testing';

import { LEGS, provideMemoryDatabase, run } from '../../testing/fixtures';
import { RoutineRepository } from '../routines/routine.repository';
import { startTimer } from '../timer/timer';
import { TimerRepository } from '../timer/timer.repository';
import { Workout } from './workout';
import { WorkoutRepository } from './workout.repository';

const GYM: Workout = run({
  type: 'gym',
  distance: null,
  routineId: LEGS.id,
  routineName: LEGS.name,
  exercises: LEGS.exercises,
});

describe('WorkoutRepository', () => {
  let workouts: WorkoutRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    workouts = TestBed.inject(WorkoutRepository);
    await TestBed.inject(RoutineRepository).save(LEGS);
  });

  it('lists the workouts between two days, from the most recent one', async () => {
    const early = run({ date: '2026-03-01' });
    await workouts.save(GYM);
    await workouts.save(early);
    await workouts.save(run({ date: '2026-04-01' }));

    expect(await workouts.list('2026-03-01', '2026-03-31')).toEqual([GYM, early]);
  });

  it('replaces a workout with its exercises', async () => {
    await workouts.save(GYM);
    const changed = { ...GYM, duration: 60, exercises: LEGS.exercises.slice(1) };
    await workouts.save(changed);

    expect(await workouts.find(GYM.id)).toEqual(changed);
  });

  it('keeps the workouts of a deleted routine', async () => {
    await workouts.save(GYM);
    await TestBed.inject(RoutineRepository).delete(LEGS.id);

    expect(await workouts.find(GYM.id)).toEqual({ ...GYM, routineId: null });
  });

  it('clears the timer only when the timed workout is saved', async () => {
    const timer = TestBed.inject(TimerRepository);
    await timer.save(startTimer('gym', LEGS.id, new Date()));
    await expect(workouts.saveTimed({ ...GYM, duration: 0 })).rejects.toThrow();
    expect(await timer.find()).toBeDefined();

    await workouts.saveTimed(GYM);

    expect(await timer.find()).toBeUndefined();
    expect(await workouts.find(GYM.id)).toEqual(GYM);
  });

  it('deletes a workout', async () => {
    await workouts.save(GYM);
    await workouts.delete(GYM.id);

    expect(await workouts.find(GYM.id)).toBeUndefined();
  });
});
