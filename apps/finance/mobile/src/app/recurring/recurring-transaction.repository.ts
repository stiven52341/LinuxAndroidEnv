import { Injectable, inject } from '@angular/core';

import { Database, SqlStatement } from '../database/database';
import { occurrenceDate } from '../shared/dates';
import { insertIfMissing } from '../transactions/transaction.repository';
import { occurrenceId } from './occurrence-id';
import { RecurringListItem, RecurringTransaction } from './recurring-transaction';

/** Stores the recurring transactions and adds their occurrences to the transactions. */
@Injectable({ providedIn: 'root' })
export class RecurringTransactionRepository {
  private readonly database = inject(Database);

  /** All the recurring transactions, the oldest first. */
  list(): Promise<RecurringListItem[]> {
    return this.database.query<RecurringListItem>(
      `SELECT r.id, r.type, r.account_id AS accountId, r.category_id AS categoryId,
         r.destination_account_id AS destinationAccountId, r.amount,
         r.destination_amount AS destinationAmount, r.note, r.frequency,
         r.start_date AS startDate, r.created_occurrences AS createdOccurrences,
         a.name AS accountName, a.currency, c.name AS categoryName,
         d.name AS destinationAccountName
       FROM recurring_transactions r
       JOIN accounts a ON a.id = r.account_id
       LEFT JOIN categories c ON c.id = r.category_id
       LEFT JOIN accounts d ON d.id = r.destination_account_id
       ORDER BY r.start_date, r.rowid`,
    );
  }

  /** Creates a recurring transaction. Its occurrences are added by `createDue`. */
  create(rule: RecurringTransaction): Promise<void> {
    return this.database.run(
      `INSERT INTO recurring_transactions (id, type, account_id, category_id,
         destination_account_id, amount, destination_amount, note, frequency, start_date,
         created_occurrences)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        rule.id,
        rule.type,
        rule.accountId,
        rule.categoryId,
        rule.destinationAccountId,
        rule.amount,
        rule.destinationAmount,
        rule.note,
        rule.frequency,
        rule.startDate,
        rule.createdOccurrences,
      ],
    );
  }

  /** Stops a recurring transaction. The transactions it created are kept. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM recurring_transactions WHERE id = ?', [id]);
  }

  /** Adds the transactions of every occurrence up to a day that were not added before. */
  async createDue(today: string): Promise<void> {
    for (const rule of await this.list()) {
      const statements = await dueStatements(rule, today);
      if (statements.length > 0) {
        await this.database.runAll(statements);
      }
    }
  }
}

async function dueStatements(rule: RecurringTransaction, today: string): Promise<SqlStatement[]> {
  const statements: SqlStatement[] = [];
  let index = rule.createdOccurrences;
  let date = occurrenceDate(rule.startDate, rule.frequency, index);
  while (date <= today) {
    statements.push(insertIfMissing({ ...rule, id: await occurrenceId(rule.id, index), date }));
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
