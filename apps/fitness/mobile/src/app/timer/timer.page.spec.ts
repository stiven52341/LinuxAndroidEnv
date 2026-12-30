import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';
import { vi } from 'vitest';

import { LEGS, PROFILE, provideMemoryDatabase } from '../../testing/fixtures';
import { ProfileRepository } from '../profile/profile.repository';
import { RoutineRepository } from '../routines/routine.repository';
import { ConfirmService } from '../shared/confirm.service';
import { startTimer } from './timer';
import { TimerPage } from './timer.page';
import { TimerRepository } from './timer.repository';

/** Gives the tests access to what the template uses. */
interface Page {
  clock(): string;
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

  async function openAfter(minutes: number): Promise<void> {
    await timers.save(startTimer('gym', LEGS.id, new Date()));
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
  });

  it('returns to the start if nothing is in progress', async () => {
    await page.ionViewWillEnter();

    expect(navigation.navigateRoot).toHaveBeenCalledWith('/tabs/today');
  });
});
