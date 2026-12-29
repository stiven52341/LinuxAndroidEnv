import { TestBed } from '@angular/core/testing';

import {
  DOLLARS,
  HOUSING_ID,
  SALARY_ID,
  expense,
  provideMemoryDatabase,
  saveAccounts,
  transfer,
} from '../../testing/fixtures';
import { TransactionRepository } from '../transactions/transaction.repository';
import { SummaryRepository } from './summary.repository';

describe('SummaryRepository', () => {
  beforeEach(async () => {
    await provideMemoryDatabase();
    await saveAccounts();
  });

  it('separates currencies, orders categories and ignores transfers', async () => {
    const transactions = TestBed.inject(TransactionRepository);
    await transactions.save(expense({ amount: 100 }));
    await transactions.save(expense({ amount: 150 }));
    await transactions.save(expense({ amount: 900, categoryId: HOUSING_ID }));
    await transactions.save(expense({ type: 'income', categoryId: SALARY_ID, amount: 5_000 }));
    await transactions.save(expense({ amount: 7, accountId: DOLLARS.id }));
    await transactions.save(transfer({ amount: 3_000, destinationAmount: 3_000 }));

    const [euros, dollars] = await TestBed.inject(SummaryRepository).summarize('2026-03');

    expect(euros).toMatchObject({ currency: 'EUR', income: 5_000, expenses: 1_150 });
    expect(
      euros.expensesByCategory.map(({ categoryName, amount }) => [categoryName, amount]),
    ).toEqual([
      ['Housing', 900],
      ['Food', 250],
    ]);
    expect(dollars).toMatchObject({ currency: 'USD', income: 0, expenses: 7 });
  });

  it('is empty in a month without transactions', async () => {
    expect(await TestBed.inject(SummaryRepository).summarize('2026-03')).toEqual([]);
  });
});
