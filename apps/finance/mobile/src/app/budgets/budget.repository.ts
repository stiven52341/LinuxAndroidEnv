import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { Budget, BudgetStatus, NamedBudget } from './budget';
import { Interval, intervalsIn } from '../shared/schedule';

/** SQLite has no booleans: it stores 0 or 1. */
type BudgetRow = Omit<NamedBudget, 'repeatsMonthly'> & { repeatsMonthly: number };

/** Stores the budgets and compares them with the expenses. */
@Injectable({ providedIn: 'root' })
export class BudgetRepository {
  private readonly database = inject(Database);

  /** Every interval of the budgets with days in a month, with what was spent in each one. */
  async listStatus(month: string): Promise<BudgetStatus[]> {
    const intervals = (await this.list()).flatMap((budget) =>
      intervalsIn(budget, month).map((interval) => ({ budget, interval })),
    );
    return Promise.all(
      intervals.map(async ({ budget, interval }) => ({
        ...budget,
        interval,
        spent: await this.spentIn(budget, interval),
      })),
    );
  }

  /** The budget with an id, if it exists. */
  async find(id: string): Promise<Budget | undefined> {
    return (await this.list()).find((budget) => budget.id === id);
  }

  /** Creates the budget, or updates it if it exists. */
  save(budget: Budget): Promise<void> {
    return this.database.run(
      `INSERT INTO budgets (id, label, category_id, currency, amount_limit, start_date,
         end_date, repeats_monthly)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         label = excluded.label,
         category_id = excluded.category_id,
         currency = excluded.currency,
         amount_limit = excluded.amount_limit,
         start_date = excluded.start_date,
         end_date = excluded.end_date,
         repeats_monthly = excluded.repeats_monthly`,
      [
        budget.id,
        budget.label,
        budget.categoryId,
        budget.currency,
        budget.limit,
        budget.startDate,
        budget.endDate,
        Number(budget.repeatsMonthly),
      ],
    );
  }

  /** Deletes a budget. Its expenses are kept and count by their category again. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM budgets WHERE id = ?', [id]);
  }

  /** All the budgets by category. */
  async list(): Promise<NamedBudget[]> {
    const rows = await this.database.query<BudgetRow>(
      `SELECT b.id, b.label, b.category_id AS categoryId, b.currency, b.amount_limit AS "limit",
         b.start_date AS startDate, b.end_date AS endDate, b.repeats_monthly AS repeatsMonthly,
         c.name AS categoryName
       FROM budgets b JOIN categories c ON c.id = b.category_id
       ORDER BY c.name COLLATE NOCASE, b.label COLLATE NOCASE, b.currency`,
    );
    return rows.map((row) => ({ ...row, repeatsMonthly: row.repeatsMonthly === 1 }));
  }

  /** Adds up the expenses assigned to the budget and the ones of its category without a budget. */
  private async spentIn(budget: Budget, { start, end }: Interval): Promise<number> {
    const [{ spent }] = await this.database.query<{ spent: number }>(
      `SELECT COALESCE(SUM(t.amount), 0) AS spent
       FROM transactions t JOIN accounts a ON a.id = t.account_id
       WHERE t.type = 'expense' AND a.currency = ? AND t.date BETWEEN ? AND ?
         AND (t.budget_id = ? OR (t.budget_id IS NULL AND t.category_id = ?))`,
      [budget.currency, start, end, budget.id, budget.categoryId],
    );
    return spent;
  }
}
