import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';
import { vi } from 'vitest';

import { PROFILE, provideMemoryDatabase } from '../../testing/fixtures';
import { today } from '../shared/dates';
import { WeighInReminder } from '../weigh-ins/weigh-in-reminder.service';
import { WeighInRepository } from '../weigh-ins/weigh-in.repository';
import { ProfileDraft, toProfileDraft } from './profile';
import { ProfileRepository } from './profile.repository';
import { WelcomePage } from './welcome.page';

/** Gives the tests access to what the template uses. */
interface Page {
  draft: { set(draft: ProfileDraft): void };
  weightText: { set(text: string): void };
  bmi(): { text: string; category: string | null } | null;
  error(): string;
  save(): Promise<void>;
}

describe('WelcomePage', () => {
  const navigation = { navigateRoot: vi.fn() };
  const reminder = { allow: vi.fn() };
  let page: Page;

  beforeEach(async () => {
    vi.resetAllMocks();
    await provideMemoryDatabase();
    TestBed.configureTestingModule({
      providers: [
        { provide: NavController, useValue: navigation },
        { provide: WeighInReminder, useValue: reminder },
      ],
    }).overrideTemplate(WelcomePage, '');
    page = TestBed.createComponent(WelcomePage).componentInstance as unknown as Page;
    page.draft.set(toProfileDraft(PROFILE));
  });

  it('shows the body mass index once there is enough to calculate it', () => {
    expect(page.bmi()).toBeNull();

    page.weightText.set('80');

    expect(page.bmi()).toEqual({ text: '26.1', category: 'Overweight' });
  });

  it('stores the profile and the first weight', async () => {
    page.weightText.set('80');
    await page.save();

    expect(await TestBed.inject(ProfileRepository).get()).toEqual(PROFILE);
    expect(await TestBed.inject(WeighInRepository).findLast()).toMatchObject({
      date: today(),
      weight: 80_000,
    });
    expect(reminder.allow).toHaveBeenCalled();
    expect(navigation.navigateRoot).toHaveBeenCalledWith('/tabs/progress');
  });

  it('stores nothing if something is missing', async () => {
    await page.save();

    expect(page.error()).toBe('Check your weight');
    expect(await TestBed.inject(ProfileRepository).find()).toBeUndefined();
  });

  it('can try again after a failure', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(TestBed.inject(ProfileRepository), 'save').mockRejectedValueOnce(new Error('full'));
    page.weightText.set('80');

    await page.save();
    expect(page.error()).toContain('not saved');
    await page.save();

    expect(page.error()).toBe('');
    expect(await TestBed.inject(WeighInRepository).list()).toHaveLength(1);
    log.mockRestore();
  });
});
