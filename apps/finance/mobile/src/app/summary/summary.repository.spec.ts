import { TestBed } from '@angular/core/testing';

import {
  CARD,
  DOLLARS,
  HOUSING_ID,
  LOAN,
  SALARY_ID,
  expense,
  provideMemoryDatabase,
  saveAccounts,
  transfer,
} from '../../testing/fixtures';
import { AccountRepository } from '../accounts/account.repository';
import { TransactionRepository } from '../transactions/transaction.repository';
import { SummaryRepository } from './summary.repository';

const MARCH = { start: '2026-03-01', end: '2026-03-31' };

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

    const [euros, dollars] = await TestBed.inject(SummaryRepository).summarize(MARCH);

    expect(euros).toMatchObject({ currency: 'EUR', income: 5_000, expenses: 1_150 });
    expect(
      euros.expensesByCategory.map(({ categoryName, amount }) => [categoryName, amount]),
    ).toEqual([
      ['Housing', 900],
      ['Food', 250],
    ]);
    expect(dollars).toMatchObject({ currency: 'USD', income: 0, expenses: 7 });
  });

  it('counts the payments of loans but not the ones of credit cards', async () => {
    const accounts = TestBed.inject(AccountRepository);
    const transactions = TestBed.inject(TransactionRepository);
    await accounts.save(CARD);
    await accounts.save(LOAN);
    await transactions.save(expense({ accountId: CARD.id, amount: 500 }));
    await transactions.save(expense({ debtAccountId: CARD.id, amount: 500, debtAmount: 500 }));
    await transactions.save(expense({ debtAccountId: LOAN.id, amount: 70, debtAmount: 70 }));

    expect(await TestBed.inject(SummaryRepository).summarize(MARCH)).toMatchObject([
      { expenses: 570 },
    ]);
  });

  it('includes the first and the last day, and no other', async () => {
    const transactions = TestBed.inject(TransactionRepository);
    for (const [date, amount] of [
      ['2026-02-28', 1],
      ['2026-03-01', 10],
      ['2026-03-31', 100],
      ['2026-04-01', 1_000],
    ] as const) {
      await transactions.save(expense({ date, amount }));
    }

    expect(await TestBed.inject(SummaryRepository).summarize(MARCH)).toMatchObject([
      { expenses: 110 },
    ]);
  });

  it('is empty in a month without transactions', async () => {
    expect(await TestBed.inject(SummaryRepository).summarize(MARCH)).toEqual([]);
  });
});
