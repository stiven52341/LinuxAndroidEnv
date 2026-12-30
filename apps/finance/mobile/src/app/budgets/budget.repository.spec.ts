import { TestBed } from '@angular/core/testing';

import {
  DOLLARS,
  FOOD_BUDGET,
  HOUSING_ID,
  expense,
  provideMemoryDatabase,
  saveAccounts,
} from '../../testing/fixtures';
import { TransactionRepository } from '../transactions/transaction.repository';
import { budgetTitle, groupByInterval, isExceeded } from './budget';
import { BudgetRepository } from './budget.repository';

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

  it('adds up only its expenses, in its days and currency', async () => {
    await transactions.save(expense({ amount: 200, date: '2026-03-01', budgetId: 'food' }));
    await transactions.save(expense({ amount: 300, date: '2026-03-15', budgetId: 'food' }));
    await transactions.save(expense({ amount: 1, date: '2026-02-28', budgetId: 'food' }));
    await transactions.save(expense({ amount: 1, date: '2026-03-16', budgetId: 'food' }));
    await transactions.save(expense({ amount: 1 }));
    await transactions.save(expense({ amount: 1, accountId: DOLLARS.id, budgetId: 'food' }));

    const [status] = await budgets.listStatus('2026-03');
    expect(status).toMatchObject({
      categoryName: 'Food',
      spent: 500,
      interval: { start: '2026-03-01', end: '2026-03-15' },
    });
    expect(isExceeded(status)).toBe(false);
  });

  it('is exceeded above the limit', async () => {
    await transactions.save(expense({ amount: 501, budgetId: 'food' }));

    expect(isExceeded((await budgets.listStatus('2026-03'))[0])).toBe(true);
  });

  it('allows a different limit for each half of the month', async () => {
    await budgets.save({
      ...FOOD_BUDGET,
      id: 'second-half',
      limit: 900,
      startDate: '2026-01-16',
      endDate: '2026-01-31',
    });
    await transactions.save(expense({ amount: 700, date: '2026-03-20', budgetId: 'second-half' }));

    const groups = groupByInterval(await budgets.listStatus('2026-03'));
    expect(
      groups.map(({ interval, budgets: [{ limit, spent }] }) => [interval.start, limit, spent]),
    ).toEqual([
      ['2026-03-01', 500, 0],
      ['2026-03-16', 900, 700],
    ]);
  });

  it('tells apart budgets of the same category by their label', async () => {
    await budgets.save({ ...FOOD_BUDGET, id: 'market', label: 'Market' });

    expect((await budgets.list()).map(budgetTitle)).toEqual(['Food', 'Market']);
  });

  it('counts an expense only in the budget chosen for it', async () => {
    await budgets.save({ ...FOOD_BUDGET, id: 'market', label: 'Market' });
    await transactions.save(expense({ amount: 200, budgetId: 'market' }));
    await transactions.save(expense({ amount: 30, categoryId: HOUSING_ID, budgetId: 'market' }));

    const statuses = await budgets.listStatus('2026-03');
    expect(statuses.map(({ id, spent }) => [id, spent])).toEqual([
      [FOOD_BUDGET.id, 0],
      ['market', 230],
    ]);
  });

  it('keeps the expenses of a deleted budget without moving them to another', async () => {
    await budgets.save({ ...FOOD_BUDGET, id: 'market', label: 'Market' });
    const bought = expense({ amount: 200, budgetId: 'market' });
    await transactions.save(bought);

    await budgets.delete('market');

    expect(await transactions.find(bought.id)).toMatchObject({ budgetId: null });
    expect(await budgets.listStatus('2026-03')).toMatchObject([{ spent: 0 }]);
  });

  it('updates and deletes a budget', async () => {
    await budgets.save({ ...FOOD_BUDGET, limit: 900, label: 'Out', repeatsMonthly: false });
    expect(await budgets.find(FOOD_BUDGET.id)).toMatchObject({
      limit: 900,
      label: 'Out',
      repeatsMonthly: false,
    });

    await budgets.delete(FOOD_BUDGET.id);
    expect(await budgets.find(FOOD_BUDGET.id)).toBeUndefined();
  });
});
