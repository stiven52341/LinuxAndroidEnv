import { TestBed } from '@angular/core/testing';
import { ActionSheetController, NavController } from '@ionic/angular';
import { vi } from 'vitest';

import { LEGS, PROFILE, provideMemoryDatabase, run } from '../../testing/fixtures';
import { ProfileRepository } from '../profile/profile.repository';
import { Routine } from '../routines/routine';
import { RoutineRepository } from '../routines/routine.repository';
import { TimerRepository } from '../timer/timer.repository';
import { DistanceTracker } from '../tracking/distance-tracker.service';
import { WeighInRepository } from '../weigh-ins/weigh-in.repository';
import { WorkoutTotals, WorkoutType } from '../workouts/workout';
import { WorkoutRepository } from '../workouts/workout.repository';
import { TodayPage } from './today.page';

/** Gives the tests access to what the template uses. */
interface Page {
  planned(): { routine: Routine; done: boolean }[];
  totals(): WorkoutTotals;
  weighInDue(): boolean;
  choose(type: WorkoutType): Promise<void>;
  ionViewWillEnter(): Promise<void>;
}

describe('TodayPage', () => {
  const navigation = { navigateForward: vi.fn() };
  const distance = { reset: vi.fn() };
  const sheet = { present: vi.fn(), onDidDismiss: vi.fn() };
  let page: Page;

  beforeEach(async () => {
    // A Thursday, one of the days of the routine.
    vi.useFakeTimers({ now: new Date(2026, 2, 19, 10), toFake: ['Date'] });
    vi.resetAllMocks();
    await provideMemoryDatabase();
    TestBed.configureTestingModule({
      providers: [
        { provide: NavController, useValue: navigation },
        { provide: DistanceTracker, useValue: distance },
        { provide: ActionSheetController, useValue: { create: async () => sheet } },
      ],
    }).overrideTemplate(TodayPage, '');
    await TestBed.inject(ProfileRepository).save(PROFILE);
    await TestBed.inject(RoutineRepository).save(LEGS);
    await TestBed.inject(RoutineRepository).save({
      ...LEGS,
      id: 'b',
      weekdays: [5],
      exercises: [],
    });
    page = TestBed.createComponent(TodayPage).componentInstance as unknown as Page;
  });

  afterEach(() => vi.useRealTimers());

  it('shows the routines of the day and whether they are done', async () => {
    await page.ionViewWillEnter();
    expect(page.planned()).toEqual([{ routine: LEGS, done: false }]);

    const gym = { type: 'gym', distance: null, routineId: LEGS.id } as const;
    await TestBed.inject(WorkoutRepository).save(run({ ...gym, date: '2026-03-19' }));
    await page.ionViewWillEnter();

    expect(page.planned()).toEqual([{ routine: LEGS, done: true }]);
  });

  it('adds up the workouts since Monday', async () => {
    await TestBed.inject(WorkoutRepository).save(run({ date: '2026-03-15' }));
    await TestBed.inject(WorkoutRepository).save(run({ date: '2026-03-16' }));
    await page.ionViewWillEnter();

    expect(page.totals()).toEqual({ count: 1, duration: 1_650, distance: 5_000 });
  });

  it('asks for the weight a month after the last time', async () => {
    const weighIns = TestBed.inject(WeighInRepository);
    await weighIns.save({ id: 'a', date: '2026-02-19', weight: 80_000 });
    await page.ionViewWillEnter();
    expect(page.weighInDue()).toBe(true);

    await weighIns.save({ id: 'b', date: '2026-03-19', weight: 79_000 });
    await page.ionViewWillEnter();
    expect(page.weighInDue()).toBe(false);
  });

  it('starts a run directly and the gym with the chosen routine', async () => {
    const timers = TestBed.inject(TimerRepository);
    await page.ionViewWillEnter();

    await page.choose('run');
    expect(await timers.find()).toMatchObject({ type: 'run', routineId: null });
    // Otherwise it would start with the distance of a discarded workout.
    expect(distance.reset).toHaveBeenCalledOnce();

    sheet.onDidDismiss.mockResolvedValue({ data: { routineId: LEGS.id } });
    await page.choose('gym');
    expect(await timers.find()).toMatchObject({ type: 'gym', routineId: LEGS.id });
    expect(navigation.navigateForward).toHaveBeenCalledTimes(2);
  });

  it('starts nothing if the user closes the list of routines', async () => {
    await page.ionViewWillEnter();
    sheet.onDidDismiss.mockResolvedValue({ role: 'cancel' });
    await page.choose('gym');

    expect(await TestBed.inject(TimerRepository).find()).toBeUndefined();
  });
});
