import { Category } from '../categories/category';
import { negateAmount, subtractAmounts } from '../shared/money';
import { Transaction } from '../transactions/transaction';
import { AccountWithBalance } from './account';

const NAME = 'Balance adjustment';

/**
 * Categories of the adjustments. Their ids are fixed, like the ones of the default categories, so
 * they are the same on every device.
 */
export const ADJUSTMENT_CATEGORIES = {
  expense: { id: '5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0009', name: NAME, type: 'expense' },
  income: { id: '5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c000a', name: NAME, type: 'income' },
} as const satisfies Record<string, Category>;

/**
 * Transaction that leaves an account with its real balance: an expense if it has less money than
 * recorded, or an income if it has more. There is none if the balance is already right.
 */
export function toAdjustment(
  account: AccountWithBalance,
  realBalance: number,
  date: string,
): Transaction | null {
  const difference = subtractAmounts(realBalance, account.balance);
  if (difference === 0) {
    return null;
  }
  const type = difference < 0 ? 'expense' : 'income';
  return {
    id: crypto.randomUUID(),
    type,
    accountId: account.id,
    categoryId: ADJUSTMENT_CATEGORIES[type].id,
    // Only the user chooses the budget of an expense.
    budgetId: null,
    destinationAccountId: null,
    destinationAmount: null,
    debtAccountId: null,
    debtAmount: null,
    amount: difference < 0 ? negateAmount(difference) : difference,
    date,
    note: '',
  };
}
