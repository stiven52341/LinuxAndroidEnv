import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { WALLET, provideMemoryDatabase, saveAccounts } from '../../testing/fixtures';
import { AccountRepository } from '../accounts/account.repository';
import { PaymentReminders } from '../payments/payment-reminders.service';
import { ConfirmService } from '../shared/confirm.service';
import { BackupFiles } from './backup-file.service';
import { BackupPage } from './backup.page';

/** Gives the tests access to what the template uses. */
interface Page {
  result(): string;
  error(): string;
  save(): Promise<void>;
  restore(input: { files: Pick<File, 'text'>[]; value: string }): Promise<void>;
}

describe('BackupPage', () => {
  const files = { save: vi.fn() };
  const confirm = { confirm: vi.fn() };
  const reminders = { refresh: vi.fn() };
  let accounts: AccountRepository;
  let page: Page;

  beforeEach(async () => {
    vi.resetAllMocks();
    await provideMemoryDatabase();
    TestBed.configureTestingModule({
      providers: [
        { provide: BackupFiles, useValue: files },
        { provide: ConfirmService, useValue: confirm },
        { provide: PaymentReminders, useValue: reminders },
      ],
    }).overrideTemplate(BackupPage, '');
    accounts = TestBed.inject(AccountRepository);
    await saveAccounts();
    page = TestBed.createComponent(BackupPage).componentInstance as unknown as Page;
  });

  /** Saves a backup, adds an account and restores the backup. */
  async function restoreAfterChange(): Promise<void> {
    files.save.mockResolvedValue(true);
    await page.save();
    const [[, content]] = files.save.mock.calls;
    await accounts.save({ ...WALLET, id: 'new' });
    await page.restore({ files: [{ text: async () => content }], value: 'backup.json' });
  }

  it('tells that the backup was saved', async () => {
    files.save.mockResolvedValue(true);
    await page.save();

    expect(page.result()).toBe('Backup saved');
  });

  it('does not tell that a cancelled backup was saved', async () => {
    files.save.mockResolvedValue(false);
    await page.save();

    expect(page.result()).toBe('');
  });

  it('restores the data and schedules its reminders', async () => {
    confirm.confirm.mockResolvedValue(true);
    await restoreAfterChange();

    expect(await accounts.list()).toHaveLength(3);
    expect(page.result()).toBe('Restored 3 accounts, 0 transactions, 0 budgets');
    expect(reminders.refresh).toHaveBeenCalled();
  });

  it('keeps the data if the user does not confirm', async () => {
    confirm.confirm.mockResolvedValue(false);
    await restoreAfterChange();

    expect(await accounts.list()).toHaveLength(4);
  });

  it('explains why a file cannot be restored, without asking', async () => {
    await page.restore({ files: [{ text: async () => 'photo' }], value: 'photo.jpg' });

    expect(page.error()).toContain('not a Finance backup');
    expect(confirm.confirm).not.toHaveBeenCalled();
  });
});
