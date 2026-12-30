import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';
import { vi } from 'vitest';

import { LEGS, PROFILE, provideMemoryDatabase, run } from '../../testing/fixtures';
import { ExerciseDraft } from '../exercises/exercise';
import { ProfileRepository } from '../profile/profile.repository';
import { RoutineRepository } from '../routines/routine.repository';
import { today } from '../shared/dates';
import { TimerRepository } from '../timer/timer.repository';
import { Workout, WorkoutType } from './workout';
import { WorkoutFormPage } from './workout-form.page';
import { WorkoutRepository } from './workout.repository';

/** Gives the tests access to what the template uses. */
interface Page {
  type: { set(type: WorkoutType): void };
  exercises(): ExerciseDraft[];
  chooseRoutine(id: string | null): void;
  changeDuration(changes: { minutes: string }): void;
  error(): string;
  save(): Promise<void>;
}

describe('WorkoutFormPage', () => {
  let workouts: WorkoutRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    TestBed.configureTestingModule({
      providers: [{ provide: NavController, useValue: { navigateBack: vi.fn() } }],
    }).overrideTemplate(WorkoutFormPage, '');
    workouts = TestBed.inject(WorkoutRepository);
    await TestBed.inject(ProfileRepository).save(PROFILE);
    await TestBed.inject(RoutineRepository).save(LEGS);
  });

  async function open(inputs: Record<string, string> = {}): Promise<Page> {
    const fixture = TestBed.createComponent(WorkoutFormPage);
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    await (fixture.componentInstance as WorkoutFormPage).ngOnInit();
    return fixture.componentInstance as unknown as Page;
  }

  function saved(): Promise<Workout[]> {
    return workouts.list('2000-01-01', today());
  }

  it('completes the timed workout with the exercises marked as done', async () => {
    const timers = TestBed.inject(TimerRepository);
    await timers.save({
      type: 'gym',
      routineId: LEGS.id,
      date: '2026-03-15',
      elapsed: 1_800_000,
      runningSince: null,
      doneExercises: ['lunge'],
    });

    const page = await open({ fromTimer: 'true' });
    await page.save();

    const [workout] = await saved();
    expect(workout).toMatchObject({
      type: 'gym',
      date: '2026-03-15',
      duration: 1_800,
      routineId: LEGS.id,
      routineName: 'Legs',
    });
    expect(workout.exercises.map(({ name }) => name)).toEqual(['Lunge']);
    expect(await timers.find()).toBeUndefined();
  });

  it('copies the exercises of a routine without sharing their ids', async () => {
    const page = await open();
    page.type.set('gym');
    page.changeDuration({ minutes: '45' });
    page.chooseRoutine(LEGS.id);
    await page.save();

    const routine = await TestBed.inject(RoutineRepository).find(LEGS.id);
    expect(routine).toEqual(LEGS);
    expect(page.exercises().map(({ id }) => id)).not.toContain('squat');
  });

  it('edits a workout', async () => {
    const workout = run();
    await workouts.save(workout);

    const page = await open({ id: workout.id });
    page.changeDuration({ minutes: '30' });
    await page.save();

    expect(await saved()).toEqual([{ ...workout, duration: 1_830 }]);
  });

  it('explains what is missing', async () => {
    const page = await open();
    await page.save();

    expect(page.error()).toBe('Check the duration');
    expect(await saved()).toEqual([]);
  });
});
