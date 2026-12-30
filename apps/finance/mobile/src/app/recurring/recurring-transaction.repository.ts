import { Injectable, inject } from '@angular/core';

import { Budget } from '../budgets/budget';
import { BudgetRepository } from '../budgets/budget.repository';
import { Database, SqlStatement } from '../database/database';
import { occurrenceDate } from '../shared/dates';
import { covers } from '../shared/schedule';
import { TransactionDetails } from '../transactions/transaction';
import { insertIfMissing } from '../transactions/transaction.repository';
import { occurrenceId } from './occurrence-id';
import { RecurringListItem, RecurringTransaction, nextDate } from './recurring-transaction';

/** Stores the recurring transactions and adds their occurrences to the transactions. */
@Injectable({ providedIn: 'root' })
export class RecurringTransactionRepository {
  private readonly database = inject(Database);
  private readonly budgets = inject(BudgetRepository);

  /** All the recurring transactions, the oldest first. */
  list(): Promise<RecurringListItem[]> {
    return this.database.query<RecurringListItem>(
      `SELECT r.id, r.type, r.account_id AS accountId, r.category_id AS categoryId,
         r.destination_account_id AS destinationAccountId, r.amount,
         r.destination_amount AS destinationAmount, r.note, r.budget_id AS budgetId,
         r.debt_account_id AS debtAccountId, r.debt_amount AS debtAmount, r.frequency,
         r.start_date AS startDate, r.created_occurrences AS createdOccurrences,
         a.name AS accountName, a.currency, c.name AS categoryName,
         d.name AS destinationAccountName, o.name AS debtAccountName
       FROM recurring_transactions r
       JOIN accounts a ON a.id = r.account_id
       LEFT JOIN categories c ON c.id = r.category_id
       LEFT JOIN accounts d ON d.id = r.destination_account_id
       LEFT JOIN accounts o ON o.id = r.debt_account_id
       ORDER BY r.start_date, r.rowid`,
    );
  }

  /** Creates a recurring transaction. Its occurrences are added by `createDue`. */
  create(rule: RecurringTransaction): Promise<void> {
    return this.database.runAll([insertRule(rule)]);
  }

  /** The recurring transaction with an id, if it exists. */
  async find(id: string): Promise<RecurringTransaction | undefined> {
    return (await this.list()).find((rule) => rule.id === id);
  }

  /** Changes what the next occurrences do, but not when. The ones already created are kept. */
  update(id: string, details: TransactionDetails): Promise<void> {
    return this.database.run(
      `UPDATE recurring_transactions SET type = ?, account_id = ?, category_id = ?,
         destination_account_id = ?, amount = ?, destination_amount = ?, note = ?,
         budget_id = ?, debt_account_id = ?, debt_amount = ?
       WHERE id = ?`,
      [...detailValues(details), id],
    );
  }

  /**
   * Replaces a recurring transaction with one that has other dates. It must have another id: the
   * ids of the occurrences come from it, and the new ones would be taken for the ones already
   * created.
   */
  replace(id: string, rule: RecurringTransaction): Promise<void> {
    return this.database.runAll([deleteRule(id), insertRule(rule)]);
  }

  /** Stops a recurring transaction. The transactions it created are kept. */
  delete(id: string): Promise<void> {
    return this.database.runAll([deleteRule(id)]);
  }

  /** Adds the transactions of every occurrence up to a day that were not added before. */
  async createDue(today: string): Promise<void> {
    const budgets = await this.budgets.list();
    for (const rule of await this.list()) {
      const budget = budgets.find(({ id }) => id === rule.budgetId);
      const statements = await dueStatements(rule, budget, today);
      if (statements.length > 0) {
        await this.database.runAll(statements);
      }
    }
  }
}

function insertRule(rule: RecurringTransaction): SqlStatement {
  return {
    statement: `INSERT INTO recurring_transactions (type, account_id, category_id,
        destination_account_id, amount, destination_amount, note, budget_id,
        debt_account_id, debt_amount, id, frequency, start_date,
        created_occurrences)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    values: [
      ...detailValues(rule),
      rule.id,
      rule.frequency,
      rule.startDate,
      rule.createdOccurrences,
    ],
  };
}

function deleteRule(id: string): SqlStatement {
  return { statement: 'DELETE FROM recurring_transactions WHERE id = ?', values: [id] };
}

function detailValues(details: TransactionDetails): SqlStatement['values'] {
  return [
    details.type,
    details.accountId,
    details.categoryId,
    details.destinationAccountId,
    details.amount,
    details.destinationAmount,
    details.note,
    details.budgetId,
    details.debtAccountId,
    details.debtAmount,
  ];
}

async function dueStatements(
  rule: RecurringTransaction,
  budget: Budget | undefined,
  today: string,
): Promise<SqlStatement[]> {
  const statements: SqlStatement[] = [];
  let index = rule.createdOccurrences;
  let date = nextDate(rule);
  while (date <= today) {
    // The budget may not cover this day, such as one of the first half of the month.
    const budgetId = budget && covers(budget, date) ? budget.id : null;
    const id = await occurrenceId(rule.id, index);
    statements.push(insertIfMissing({ ...rule, id, date, budgetId }));
    index++;
    date = occurrenceDate(rule.startDate, rule.frequency, index);
  }
  if (statements.length > 0) {
    // The counter prevents an occurrence the user deleted from being created again.
    statements.push({
      statement: 'UPDATE recurring_transactions SET created_occurrences = ? WHERE id = ?',
      values: [index, rule.id],
    });
  }
  return statements;
}
