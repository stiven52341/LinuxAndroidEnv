import { TestBed } from '@angular/core/testing';

import {
  CARD,
  FOOD_BUDGET,
  expense,
  provideMemoryDatabase,
  saveAccounts,
} from '../../testing/fixtures';
import { AccountRepository } from '../accounts/account.repository';
import { BudgetRepository } from '../budgets/budget.repository';
import { TransactionRepository } from '../transactions/transaction.repository';
import { occurrenceId } from './occurrence-id';
import { RecurringTransaction } from './recurring-transaction';
import { RecurringTransactionRepository } from './recurring-transaction.repository';

const RENT: RecurringTransaction = {
  ...expense(),
  id: 'rent',
  frequency: 'monthly',
  startDate: '2026-01-31',
  createdOccurrences: 0,
};

describe('RecurringTransactionRepository', () => {
  let recurring: RecurringTransactionRepository;
  let transactions: TransactionRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    recurring = TestBed.inject(RecurringTransactionRepository);
    transactions = TestBed.inject(TransactionRepository);
    await saveAccounts();
    await recurring.create(RENT);
  });

  async function datesIn(month: string): Promise<string[]> {
    return (await transactions.listByMonth(month)).map(({ date }) => date);
  }

  it('creates every occurrence missed since the last time', async () => {
    await recurring.createDue('2026-03-30');

    expect(await datesIn('2026-01')).toEqual(['2026-01-31']);
    expect(await datesIn('2026-02')).toEqual(['2026-02-28']);
    expect(await datesIn('2026-03')).toEqual([]);
  });

  it('does not duplicate occurrences', async () => {
    await Promise.all([recurring.createDue('2026-01-31'), recurring.createDue('2026-01-31')]);
    await recurring.createDue('2026-02-01');

    expect(await datesIn('2026-01')).toHaveLength(1);
  });

  it('does not create again an occurrence the user deleted', async () => {
    await recurring.createDue('2026-01-31');
    await transactions.delete(await occurrenceId(RENT.id, 0));
    await recurring.createDue('2026-01-31');

    expect(await datesIn('2026-01')).toEqual([]);
  });

  it('uses its budget only in the days that the budget covers', async () => {
    await TestBed.inject(BudgetRepository).save(FOOD_BUDGET);
    await recurring.create({
      ...RENT,
      id: 'weekly',
      frequency: 'weekly',
      startDate: '2026-03-10',
      budgetId: FOOD_BUDGET.id,
    });
    await recurring.createDue('2026-03-17');

    const created = await transactions.listByMonth('2026-03');
    expect(created.map(({ date, budgetId }) => [date, budgetId])).toEqual([
      ['2026-03-17', null],
      ['2026-03-10', FOOD_BUDGET.id],
    ]);
  });

  it('pays its debt in each occurrence', async () => {
    await TestBed.inject(AccountRepository).save(CARD);
    await recurring.update(RENT.id, { ...RENT, debtAccountId: CARD.id, debtAmount: 100 });
    await recurring.createDue('2026-01-31');

    expect(await transactions.listByMonth('2026-01')).toMatchObject([
      { debtAccountId: CARD.id, debtAmount: 100, debtAccountName: 'Card' },
    ]);
  });

  it('changes only the next occurrences', async () => {
    await recurring.createDue('2026-01-31');
    await recurring.update(RENT.id, { ...RENT, amount: 900 });
    await recurring.createDue('2026-03-31');

    const amounts = async (month: string) =>
      (await transactions.listByMonth(month)).map(({ date, amount }) => [date, amount]);
    expect(await amounts('2026-01')).toEqual([['2026-01-31', 100]]);
    expect(await amounts('2026-02')).toEqual([['2026-02-28', 900]]);
    expect(await amounts('2026-03')).toEqual([['2026-03-31', 900]]);
  });

  it('continues on other dates when it is replaced', async () => {
    await recurring.createDue('2026-01-31');
    await recurring.replace(RENT.id, { ...RENT, id: 'new', startDate: '2026-02-10' });
    await recurring.createDue('2026-03-31');

    expect(await datesIn('2026-01')).toEqual(['2026-01-31']);
    expect(await datesIn('2026-02')).toEqual(['2026-02-10']);
    expect(await datesIn('2026-03')).toEqual(['2026-03-10']);
  });

  it('keeps the created transactions when it is deleted', async () => {
    await recurring.createDue('2026-01-31');
    await recurring.delete(RENT.id);
    await recurring.createDue('2026-02-28');

    expect(await datesIn('2026-01')).toHaveLength(1);
    expect(await datesIn('2026-02')).toEqual([]);
  });
});

describe('occurrenceId', () => {
  it('is a stable UUID that differs between occurrences', async () => {
    const first = await occurrenceId('rent', 0);

    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(await occurrenceId('rent', 0)).toBe(first);
    expect(await occurrenceId('rent', 1)).not.toBe(first);
  });
});
