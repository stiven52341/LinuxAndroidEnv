import { CARD, WALLET } from '../../testing/fixtures';
import { ADJUSTMENT_CATEGORIES, toAdjustment } from './balance-adjustment';

const DATE = '2026-03-15';

describe('toAdjustment', () => {
  it('is an expense if the account has less than recorded', () => {
    expect(toAdjustment({ ...WALLET, balance: 100_000 }, 98_500, DATE)).toMatchObject({
      type: 'expense',
      accountId: WALLET.id,
      categoryId: ADJUSTMENT_CATEGORIES.expense.id,
      budgetId: null,
      amount: 1500,
      date: DATE,
    });
  });

  it('is an income if the account has more than recorded', () => {
    expect(toAdjustment({ ...WALLET, balance: 100_000 }, 101_500, DATE)).toMatchObject({
      type: 'income',
      categoryId: ADJUSTMENT_CATEGORIES.income.id,
      amount: 1500,
    });
  });

  it('is an expense if more is owed than recorded', () => {
    expect(toAdjustment({ ...CARD, balance: -30_000 }, -32_000, DATE)).toMatchObject({
      type: 'expense',
      amount: 2000,
    });
  });

  it('is nothing if the balance is right', () => {
    expect(toAdjustment({ ...WALLET, balance: 100 }, 100, DATE)).toBeNull();
  });
});
