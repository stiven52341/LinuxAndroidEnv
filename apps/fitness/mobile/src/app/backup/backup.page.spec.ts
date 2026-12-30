import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';
import { vi } from 'vitest';

import { PROFILE, provideMemoryDatabase, run } from '../../testing/fixtures';
import { MemoryDatabase } from '../../testing/memory-database';
import { ProfileRepository } from '../profile/profile.repository';
import { ConfirmService } from '../shared/confirm.service';
import { WeighInReminder } from '../weigh-ins/weigh-in-reminder.service';
import { WorkoutRepository } from '../workouts/workout.repository';
import { BackupFiles } from './backup-file.service';
import { BackupPage } from './backup.page';

/** Gives the tests access to what the template uses. */
interface Page {
  result(): string;
  error(): string;
  hasData(): boolean;
  ionViewWillEnter(): Promise<void>;
  save(): Promise<void>;
  restore(input: { files: Pick<File, 'text'>[]; value: string }): Promise<void>;
}

describe('BackupPage', () => {
  const files = { save: vi.fn() };
  const confirm = { confirm: vi.fn() };
  const reminder = { refresh: vi.fn(), allow: vi.fn() };
  const navigation = { navigateRoot: vi.fn() };
  let database: MemoryDatabase;
  let workouts: WorkoutRepository;
  let page: Page;

  beforeEach(async () => {
    vi.resetAllMocks();
    database = await provideMemoryDatabase();
    TestBed.configureTestingModule({
      providers: [
        { provide: BackupFiles, useValue: files },
        { provide: ConfirmService, useValue: confirm },
        { provide: WeighInReminder, useValue: reminder },
        { provide: NavController, useValue: navigation },
      ],
    }).overrideTemplate(BackupPage, '');
    workouts = TestBed.inject(WorkoutRepository);
    await TestBed.inject(ProfileRepository).save(PROFILE);
    await workouts.save(run());
    page = TestBed.createComponent(BackupPage).componentInstance as unknown as Page;
    await page.ionViewWillEnter();
  });

  /** Saves a backup and returns the content of its file. */
  async function saveBackup(): Promise<string> {
    files.save.mockResolvedValue(true);
    await page.save();
    return files.save.mock.calls[0][1];
  }

  async function restore(content: string): Promise<void> {
    await page.restore({ files: [{ text: async () => content }], value: 'backup.json' });
  }

  function countWorkouts(): Promise<number> {
    return workouts.list('2000-01-01', '2100-01-01').then(({ length }) => length);
  }

  it('only tells that the backup was saved if it was', async () => {
    files.save.mockResolvedValue(false);
    await page.save();
    expect(page.result()).toBe('');

    files.save.mockResolvedValue(true);
    await page.save();
    expect(page.result()).toBe('Backup saved');
  });

  it('restores the data and moves the reminder', async () => {
    const content = await saveBackup();
    await workouts.save(run());
    confirm.confirm.mockResolvedValue(true);
    await restore(content);

    expect(await countWorkouts()).toBe(1);
    expect(page.result()).toBe('Restored 0 weights, 1 workout, 0 routines');
    expect(reminder.refresh).toHaveBeenCalled();
  });

  it('keeps the data if the user does not confirm', async () => {
    const content = await saveBackup();
    await workouts.save(run());
    confirm.confirm.mockResolvedValue(false);
    await restore(content);

    expect(await countWorkouts()).toBe(2);
  });

  it('recovers the data of a new installation without asking', async () => {
    const content = await saveBackup();
    await database.runScript('DELETE FROM profile; DELETE FROM workouts;');
    await page.ionViewWillEnter();
    expect(page.hasData()).toBe(false);

    await restore(content);

    expect(await countWorkouts()).toBe(1);
    expect(await TestBed.inject(ProfileRepository).get()).toEqual(PROFILE);
    expect(confirm.confirm).not.toHaveBeenCalled();
    expect(navigation.navigateRoot).toHaveBeenCalledWith('/tabs/today');
  });

  it('explains why a file cannot be restored, without asking', async () => {
    await restore('photo');

    expect(page.error()).toContain('not a Fitness backup');
    expect(confirm.confirm).not.toHaveBeenCalled();
  });
});
