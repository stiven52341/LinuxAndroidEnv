import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';
import { vi } from 'vitest';

import { LEGS, PROFILE, provideMemoryDatabase } from '../../testing/fixtures';
import { ProfileRepository } from '../profile/profile.repository';
import { RoutineRepository } from '../routines/routine.repository';
import { ConfirmService } from '../shared/confirm.service';
import { DistanceTracker } from '../tracking/distance-tracker.service';
import { WorkoutType } from '../workouts/workout';
import { startTimer } from './timer';
import { TimerPage } from './timer.page';
import { TimerRepository } from './timer.repository';

/** Gives the tests access to what the template uses. */
interface Page {
  clock(): string;
  pace(): string;
  signalMessage(): string;
  pause(): Promise<void>;
  resume(): Promise<void>;
  exercises(): { id: string; done: boolean }[];
  toggle(id: string): Promise<void>;
  finish(): Promise<void>;
  discard(): Promise<void>;
  ionViewWillEnter(): Promise<void>;
  ionViewWillLeave(): void;
}

describe('TimerPage', () => {
  const navigation = { navigateForward: vi.fn(), navigateBack: vi.fn(), navigateRoot: vi.fn() };
  const confirm = { confirm: vi.fn() };
  const tracker = { start: vi.fn(), stop: vi.fn(), reset: vi.fn(), read: vi.fn() };
  let timers: TimerRepository;
  let page: Page;

  beforeEach(async () => {
    vi.useFakeTimers({ now: new Date(2026, 2, 19, 10), toFake: ['Date', 'setInterval'] });
    vi.resetAllMocks();
    await provideMemoryDatabase();
    TestBed.configureTestingModule({
      providers: [
        { provide: NavController, useValue: navigation },
        { provide: ConfirmService, useValue: confirm },
        { provide: DistanceTracker, useValue: tracker },
      ],
    }).overrideTemplate(TimerPage, '');
    await TestBed.inject(ProfileRepository).save(PROFILE);
    await TestBed.inject(RoutineRepository).save(LEGS);
    timers = TestBed.inject(TimerRepository);
    page = TestBed.createComponent(TimerPage).componentInstance as unknown as Page;
  });

  afterEach(() => {
    page.ionViewWillLeave();
    vi.useRealTimers();
  });

  async function openAfter(minutes: number, type: WorkoutType = 'gym'): Promise<void> {
    await timers.save(startTimer(type, type === 'gym' ? LEGS.id : null, new Date()));
    vi.setSystemTime(Date.now() + minutes * 60_000);
    await page.ionViewWillEnter();
  }

  it('shows the right time after the app was closed, and keeps counting', async () => {
    await openAfter(65);
    expect(page.clock()).toBe('1:05:00');

    vi.advanceTimersByTime(3_000);

    expect(page.clock()).toBe('1:05:03');
  });

  it('remembers the exercises done', async () => {
    await openAfter(1);
    await page.toggle('squat');

    expect(page.exercises()).toMatchObject([
      { id: 'squat', done: true },
      { id: 'lunge', done: false },
    ]);
    expect((await timers.find())?.doneExercises).toEqual(['squat']);
  });

  it('stops the time when it finishes, without losing it', async () => {
    await openAfter(30);
    await page.finish();

    expect(await timers.find()).toMatchObject({ elapsed: 1_800_000, runningSince: null });
    expect(navigation.navigateForward).toHaveBeenCalledWith('/workouts/new?fromTimer=true');
  });

  it('only discards the workout if the user confirms', async () => {
    await openAfter(1);
    confirm.confirm.mockResolvedValue(false);
    await page.discard();
    expect(await timers.find()).toBeDefined();

    confirm.confirm.mockResolvedValue(true);
    await page.discard();
    expect(await timers.find()).toBeUndefined();
    expect(tracker.reset).toHaveBeenCalledOnce();
  });

  it('measures the distance of a run only while the time runs', async () => {
    tracker.read.mockResolvedValue({ meters: 2_000, signal: 'good' });
    await openAfter(11, 'run');
    expect(tracker.start).toHaveBeenCalledOnce();
    expect(page.pace()).toBe('5:30 /km');

    await page.pause();
    expect(tracker.stop).toHaveBeenCalledOnce();
    await page.resume();
    expect(tracker.start).toHaveBeenCalledTimes(2);
  });

  it('explains what stops the measure, except in a pause', async () => {
    tracker.read.mockResolvedValue({ meters: 0, signal: 'off' });
    await openAfter(1, 'walk');
    expect(page.signalMessage()).toContain('Turn on the location');
    expect(page.pace()).toBe('–');

    await page.pause();
    expect(page.signalMessage()).toBe('');
  });

  it('never uses the location in the gym', async () => {
    await openAfter(1);
    await page.pause();

    expect(tracker.start).not.toHaveBeenCalled();
    expect(tracker.read).not.toHaveBeenCalled();
  });

  it('returns to the start if nothing is in progress', async () => {
    await page.ionViewWillEnter();

    expect(navigation.navigateRoot).toHaveBeenCalledWith('/tabs/today');
  });
});
