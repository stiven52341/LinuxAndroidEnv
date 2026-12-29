import { TestBed } from '@angular/core/testing';

import {
  DOLLARS,
  FOOD_ID,
  HOUSING_ID,
  expense,
  provideMemoryDatabase,
  saveAccounts,
} from '../../testing/fixtures';
import { TransactionRepository } from '../transactions/transaction.repository';
import { isExceeded } from './budget';
import { BudgetRepository } from './budget.repository';

const FOOD_BUDGET = { id: 'food', categoryId: FOOD_ID, currency: 'EUR', monthlyLimit: 500 };

describe('BudgetRepository', () => {
  let budgets: BudgetRepository;
  let transactions: TransactionRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    budgets = TestBed.inject(BudgetRepository);
    transactions = TestBed.inject(TransactionRepository);
    await saveAccounts();
    await budgets.save(FOOD_BUDGET);
  });

  it('adds up only the expenses of its month, category and currency', async () => {
    await transactions.save(expense({ amount: 200 }));
    await transactions.save(expense({ amount: 300 }));
    await transactions.save(expense({ amount: 1, date: '2026-04-01' }));
    await transactions.save(expense({ amount: 1, categoryId: HOUSING_ID }));
    await transactions.save(expense({ amount: 1, accountId: DOLLARS.id }));

    const [status] = await budgets.listStatus('2026-03');
    expect(status).toMatchObject({ categoryName: 'Food', spent: 500 });
    expect(isExceeded(status)).toBe(false);
  });

  it('is exceeded above the limit', async () => {
    await transactions.save(expense({ amount: 501 }));

    expect(isExceeded((await budgets.listStatus('2026-03'))[0])).toBe(true);
  });

  it('keeps one budget per category and currency', async () => {
    await budgets.save({ ...FOOD_BUDGET, id: 'other', monthlyLimit: 900 });

    const statuses = await budgets.listStatus('2026-03');
    expect(statuses.map(({ monthlyLimit }) => monthlyLimit)).toEqual([900]);
  });
});
