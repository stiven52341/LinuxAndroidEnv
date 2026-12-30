import { Injectable, inject } from '@angular/core';

import { Database, SqlStatement } from '../database/database';
import { addMonths, firstDay } from '../shared/dates';
import { Transaction, TransactionListItem } from './transaction';

const INSERT = `
  INSERT INTO transactions (id, type, account_id, category_id, destination_account_id,
    amount, destination_amount, date, note, budget_id, debt_account_id, debt_amount)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

/** Statement that creates a transaction, or does nothing if it already exists. */
export function insertIfMissing(transaction: Transaction): SqlStatement {
  return { statement: `${INSERT} ON CONFLICT (id) DO NOTHING`, values: toValues(transaction) };
}

/** Stores the transactions. */
@Injectable({ providedIn: 'root' })
export class TransactionRepository {
  private readonly database = inject(Database);

  /** Transactions of a month, the most recent first. */
  listByMonth(month: string): Promise<TransactionListItem[]> {
    return this.database.query<TransactionListItem>(
      `SELECT t.id, t.type, t.account_id AS accountId, t.category_id AS categoryId,
         t.destination_account_id AS destinationAccountId, t.amount,
         t.destination_amount AS destinationAmount, t.date, t.note,
         t.budget_id AS budgetId, t.debt_account_id AS debtAccountId, t.debt_amount AS debtAmount,
         a.name AS accountName, a.currency, c.name AS categoryName,
         d.name AS destinationAccountName, o.name AS debtAccountName
       FROM transactions t
       JOIN accounts a ON a.id = t.account_id
       LEFT JOIN categories c ON c.id = t.category_id
       LEFT JOIN accounts d ON d.id = t.destination_account_id
       LEFT JOIN accounts o ON o.id = t.debt_account_id
       WHERE t.date >= ? AND t.date < ?
       ORDER BY t.date DESC, t.rowid DESC`,
      [firstDay(month), firstDay(addMonths(month, 1))],
    );
  }

  /** The transaction with an id, if it exists. */
  async find(id: string): Promise<Transaction | undefined> {
    const rows = await this.database.query<Transaction>(
      `SELECT id, type, account_id AS accountId, category_id AS categoryId,
         destination_account_id AS destinationAccountId, amount,
         destination_amount AS destinationAmount, date, note,
         budget_id AS budgetId, debt_account_id AS debtAccountId, debt_amount AS debtAmount
       FROM transactions WHERE id = ?`,
      [id],
    );
    return rows[0];
  }

  /** Creates the transaction, or updates it if it exists. */
  save(transaction: Transaction): Promise<void> {
    return this.database.run(
      `${INSERT}
       ON CONFLICT (id) DO UPDATE SET
         type = excluded.type,
         account_id = excluded.account_id,
         category_id = excluded.category_id,
         destination_account_id = excluded.destination_account_id,
         amount = excluded.amount,
         destination_amount = excluded.destination_amount,
         date = excluded.date,
         note = excluded.note,
         budget_id = excluded.budget_id,
         debt_account_id = excluded.debt_account_id,
         debt_amount = excluded.debt_amount`,
      toValues(transaction),
    );
  }

  /** Deletes a transaction. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM transactions WHERE id = ?', [id]);
  }
}

function toValues(transaction: Transaction): SqlStatement['values'] {
  return [
    transaction.id,
    transaction.type,
    transaction.accountId,
    transaction.categoryId,
    transaction.destinationAccountId,
    transaction.amount,
    transaction.destinationAmount,
    transaction.date,
    transaction.note,
    transaction.budgetId,
    transaction.debtAccountId,
    transaction.debtAmount,
  ];
}
