import { TestBed } from '@angular/core/testing';

import {
  CARD_PAYMENT,
  FOOD_BUDGET,
  RENT,
  WALLET,
  expense,
  provideMemoryDatabase,
  saveAccounts,
  transfer,
} from '../../testing/fixtures';
import { MemoryDatabase } from '../../testing/memory-database';
import { AccountRepository } from '../accounts/account.repository';
import { BudgetRepository } from '../budgets/budget.repository';
import { PaymentRepository } from '../payments/payment.repository';
import { InvalidInputError } from '../shared/form-error';
import { TransactionRepository } from '../transactions/transaction.repository';
import { Backup, SCHEMA_VERSION, formatBackup, parseBackup } from './backup';
import { BACKUP_TABLES, BackupRepository } from './backup.repository';

describe('BackupRepository', () => {
  let database: MemoryDatabase;
  let backups: BackupRepository;

  beforeEach(async () => {
    database = await provideMemoryDatabase();
    backups = TestBed.inject(BackupRepository);
    await saveAccounts();
    await TestBed.inject(TransactionRepository).save(transfer({ note: "Mom's 🎁" }));
    await TestBed.inject(BudgetRepository).save(FOOD_BUDGET);
    await TestBed.inject(TransactionRepository).save(expense({ budgetId: FOOD_BUDGET.id }));
    const payments = TestBed.inject(PaymentRepository);
    await payments.save(RENT);
    await payments.save(CARD_PAYMENT);
    await payments.markPaid(RENT.id, '2026-01', expense());
    await payments.markPaid(CARD_PAYMENT.id, '2026-01');
  });

  /** Backup of the data above, changed as a damaged or older file would be. */
  async function changedBackup(change: (backup: Backup) => void): Promise<Backup> {
    const backup = await backups.create();
    change(backup);
    return backup;
  }

  it('includes every table with data', async () => {
    const tables = await database.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name <> 'schema_migrations'",
    );

    expect([...BACKUP_TABLES].sort()).toEqual(tables.map(({ name }) => name).sort());
  });

  it('replaces the data with the one of the file', async () => {
    const backup = await backups.create();
    const accounts = TestBed.inject(AccountRepository);
    await accounts.save({ ...WALLET, name: 'Changed' });
    await accounts.save({ ...WALLET, id: 'new' });

    await backups.restore(parseBackup(formatBackup(backup)));

    expect((await backups.create()).tables).toEqual(backup.tables);
  });

  it('restores into an app without data', async () => {
    const backup = await backups.create();
    await database.runScript(
      [...BACKUP_TABLES]
        .reverse()
        .map((table) => `DELETE FROM ${table};`)
        .join('\n'),
    );

    await backups.restore(backup);

    expect((await backups.create()).tables).toEqual(backup.tables);
  });

  it('gives the default value to what an older backup does not have', async () => {
    const backup = await changedBackup((older) => {
      older.schemaVersion = SCHEMA_VERSION - 1;
      older.tables['paid_payments'].forEach((row) => delete row['transaction_id']);
      older.tables['transactions'].forEach((row) => delete row['budget_id']);
      delete older.tables['budgets'];
    });

    await backups.restore(backup);

    const { tables } = await backups.create();
    expect(tables['paid_payments'].map((row) => row['transaction_id'])).toEqual([null, null]);
    expect(tables['budgets']).toEqual([]);
  });

  it.each<[string, (backup: Backup) => void]>([
    ['a missing table', ({ tables }) => delete tables['budgets']],
    ['a missing column', ({ tables }) => delete tables['accounts'][0]['name']],
    ['an unknown column', ({ tables }) => (tables['accounts'][0]['id) --'] = 1)],
    ['money with decimals', ({ tables }) => (tables['transactions'][0]['amount'] = 0.5)],
    ['text instead of money', ({ tables }) => (tables['transactions'][0]['amount'] = '5')],
  ])('rejects a backup with %s', async (_, damage) => {
    const { tables } = await backups.create();

    await expect(backups.restore(await changedBackup(damage))).rejects.toThrow(InvalidInputError);

    expect((await backups.create()).tables).toEqual(tables);
  });

  it('changes nothing if a record refers to one that is not in the backup', async () => {
    const { tables } = await backups.create();
    const backup = await changedBackup((damaged) => (damaged.tables['accounts'] = []));

    await expect(backups.restore(backup)).rejects.toThrow();

    expect((await backups.create()).tables).toEqual(tables);
  });
});
