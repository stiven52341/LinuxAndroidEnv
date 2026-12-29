import { TestBed } from '@angular/core/testing';

import { expense, provideMemoryDatabase, saveAccounts, transfer } from '../../testing/fixtures';
import { TransactionRepository } from './transaction.repository';

describe('TransactionRepository', () => {
  let transactions: TransactionRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    transactions = TestBed.inject(TransactionRepository);
    await saveAccounts();
  });

  it('lists only the month, the most recent first', async () => {
    for (const date of ['2026-02-28', '2026-03-01', '2026-03-31', '2026-04-01']) {
      await transactions.save(expense({ date }));
    }

    const dates = (await transactions.listByMonth('2026-03')).map(({ date }) => date);
    expect(dates).toEqual(['2026-03-31', '2026-03-01']);
  });

  it('includes the names needed to show a transfer', async () => {
    await transactions.save(transfer());

    expect((await transactions.listByMonth('2026-03'))[0]).toMatchObject({
      accountName: 'Wallet',
      destinationAccountName: 'Bank',
      categoryName: null,
      currency: 'EUR',
    });
  });

  it('updates and deletes a transaction', async () => {
    const original = expense();
    await transactions.save(original);
    await transactions.save({ ...original, amount: 999 });
    expect((await transactions.find(original.id))?.amount).toBe(999);

    await transactions.delete(original.id);
    expect(await transactions.find(original.id)).toBeUndefined();
  });

  it('rejects inconsistent transactions', async () => {
    await expect(transactions.save(expense({ amount: 0 }))).rejects.toThrow();
    await expect(transactions.save(expense({ categoryId: null }))).rejects.toThrow();
    await expect(transactions.save(expense({ accountId: 'missing' }))).rejects.toThrow();
  });
});
