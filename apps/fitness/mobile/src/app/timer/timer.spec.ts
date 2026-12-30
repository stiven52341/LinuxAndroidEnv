import { TestBed } from '@angular/core/testing';

import { LEGS, provideMemoryDatabase } from '../../testing/fixtures';
import { RoutineRepository } from '../routines/routine.repository';
import { elapsedSeconds, pauseTimer, resumeTimer, startTimer, toggleExercise } from './timer';
import { TimerRepository } from './timer.repository';

/** Moment some minutes after the start. */
function minute(minutes: number): Date {
  return new Date(2026, 2, 15, 7, minutes);
}

describe('timer', () => {
  const started = startTimer('run', null, minute(0));

  it('counts from its start', () => {
    expect(started.date).toBe('2026-03-15');
    expect(elapsedSeconds(started, minute(10))).toBe(600);
  });

  it('does not count the pauses', () => {
    const paused = pauseTimer(started, minute(10));
    const resumed = resumeTimer(paused, minute(30));

    expect(elapsedSeconds(paused, minute(30))).toBe(600);
    expect(elapsedSeconds(resumed, minute(35))).toBe(900);
  });

  it('ignores a second pause or start', () => {
    const paused = pauseTimer(started, minute(10));

    expect(pauseTimer(paused, minute(20))).toEqual(paused);
    expect(resumeTimer(started, minute(5))).toEqual(started);
  });

  it('never goes back if the clock does', () => {
    expect(elapsedSeconds(started, minute(-5))).toBe(0);
  });

  it('marks exercises as done and as not done', () => {
    const done = toggleExercise(toggleExercise(started, 'squat'), 'lunge');

    expect(done.doneExercises).toEqual(['squat', 'lunge']);
    expect(toggleExercise(done, 'squat').doneExercises).toEqual(['lunge']);
  });
});

describe('TimerRepository', () => {
  it('keeps one workout in progress until it is discarded', async () => {
    await provideMemoryDatabase();
    const timers = TestBed.inject(TimerRepository);
    expect(await timers.find()).toBeUndefined();

    await TestBed.inject(RoutineRepository).save(LEGS);
    await timers.save(startTimer('run', null, minute(0)));
    const gym = toggleExercise(startTimer('gym', LEGS.id, minute(1)), 'squat');
    await timers.save(gym);
    expect(await timers.find()).toEqual(gym);

    await timers.delete();
    expect(await timers.find()).toBeUndefined();
  });
});
