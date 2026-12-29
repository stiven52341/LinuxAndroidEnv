import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { addMonths, firstDay } from '../shared/dates';
import { addAmounts } from '../shared/money';

/** Money spent in a category, in minor units. */
export interface CategoryExpense {
  categoryId: string;
  categoryName: string;
  amount: number;
}

/** Movements of a month in one currency, in minor units. Transfers are not included. */
export interface MonthlySummary {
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

/** Calculates the monthly summaries. */
@Injectable({ providedIn: 'root' })
export class SummaryRepository {
  private readonly database = inject(Database);

  /** Summary of a month for each currency with movements. Currencies are never added up. */
  async summarize(month: string): Promise<MonthlySummary[]> {
    const totals = await this.database.query<CategoryTotal>(
      `SELECT a.currency, t.type, c.id AS categoryId, c.name AS categoryName,
         SUM(t.amount) AS amount
       FROM transactions t
       JOIN accounts a ON a.id = t.account_id
       JOIN categories c ON c.id = t.category_id
       WHERE t.date >= ? AND t.date < ?
       GROUP BY a.currency, t.type, c.id
       ORDER BY a.currency, amount DESC, c.name`,
      [firstDay(month), firstDay(addMonths(month, 1))],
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

function toSummary(currency: string, totals: CategoryTotal[]): MonthlySummary {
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
