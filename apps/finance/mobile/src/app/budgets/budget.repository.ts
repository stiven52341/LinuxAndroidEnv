import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { addMonths, firstDay } from '../shared/dates';
import { Budget, BudgetStatus } from './budget';

/** Stores the budgets and compares them with the expenses. */
@Injectable({ providedIn: 'root' })
export class BudgetRepository {
  private readonly database = inject(Database);

  /** All the budgets by category, with what was spent in a month. */
  listStatus(month: string): Promise<BudgetStatus[]> {
    return this.database.query<BudgetStatus>(
      `SELECT b.id, b.category_id AS categoryId, b.currency, b.monthly_limit AS monthlyLimit,
         c.name AS categoryName,
         COALESCE((
           SELECT SUM(t.amount) FROM transactions t JOIN accounts a ON a.id = t.account_id
           WHERE t.type = 'expense' AND t.category_id = b.category_id
             AND a.currency = b.currency AND t.date >= ? AND t.date < ?
         ), 0) AS spent
       FROM budgets b JOIN categories c ON c.id = b.category_id
       ORDER BY c.name COLLATE NOCASE, b.currency`,
      [firstDay(month), firstDay(addMonths(month, 1))],
    );
  }

  /** Creates the budget, or changes its limit if the category already has one in the currency. */
  save(budget: Budget): Promise<void> {
    return this.database.run(
      `INSERT INTO budgets (id, category_id, currency, monthly_limit) VALUES (?, ?, ?, ?)
       ON CONFLICT (category_id, currency) DO UPDATE SET monthly_limit = excluded.monthly_limit`,
      [budget.id, budget.categoryId, budget.currency, budget.monthlyLimit],
    );
  }

  /** Deletes a budget. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM budgets WHERE id = ?', [id]);
  }
}
