import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { addAmounts } from '../shared/money';
import { Interval } from '../shared/schedule';

/** Money spent in a category, in minor units. */
export interface CategoryExpense {
  categoryId: string;
  categoryName: string;
  amount: number;
}

/**
 * Movements of some days in one currency, in minor units. Transfers are not included, and neither
 * are the payments of credit cards, because the purchases made with them are already expenses.
 */
export interface CurrencySummary {
  currency: string;
  income: number;
  expenses: number;
  /** The largest first. */
  expensesByCategory: CategoryExpense[];
}

interface CategoryTotal {
  currency: string;
  type: 'expense' | 'income';
  categoryId: string;
  categoryName: string;
  amount: number;
}

/** Calculates the summaries. */
@Injectable({ providedIn: 'root' })
export class SummaryRepository {
  private readonly database = inject(Database);

  /** Summary of some days for each currency with movements. Currencies are never added up. */
  async summarize({ start, end }: Interval): Promise<CurrencySummary[]> {
    const totals = await this.database.query<CategoryTotal>(
      `SELECT a.currency, t.type, c.id AS categoryId, c.name AS categoryName,
         SUM(t.amount) AS amount
       FROM transactions t
       JOIN accounts a ON a.id = t.account_id
       JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts d ON d.id = t.debt_account_id
       WHERE t.date >= ? AND t.date <= ? AND d.type IS NOT 'credit_card'
       GROUP BY a.currency, t.type, c.id
       ORDER BY a.currency, amount DESC, c.name`,
      [start, end],
    );
    const currencies = [...new Set(totals.map(({ currency }) => currency))];
    return currencies.map((currency) =>
      toSummary(
        currency,
        totals.filter((total) => total.currency === currency),
      ),
    );
  }
}

function toSummary(currency: string, totals: CategoryTotal[]): CurrencySummary {
  const expenses = totals.filter(({ type }) => type === 'expense');
  const income = totals.filter(({ type }) => type === 'income');
  return {
    currency,
    income: addUp(income),
    expenses: addUp(expenses),
    expensesByCategory: expenses.map(({ categoryId, categoryName, amount }) => ({
      categoryId,
      categoryName,
      amount,
    })),
  };
}

function addUp(totals: CategoryTotal[]): number {
  return addAmounts(totals.map(({ amount }) => amount));
}
