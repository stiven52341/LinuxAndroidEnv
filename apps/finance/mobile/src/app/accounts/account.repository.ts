import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { Account, AccountWithBalance } from './account';

/** Stores the accounts. */
@Injectable({ providedIn: 'root' })
export class AccountRepository {
  private readonly database = inject(Database);

  /** All the accounts by name, with their balances. */
  list(): Promise<AccountWithBalance[]> {
    return this.database.query<AccountWithBalance>(`
      SELECT id, name, type, currency, opening_balance AS openingBalance,
        credit_limit AS creditLimit, closing_day AS closingDay,
        opening_balance
        + COALESCE((
            SELECT SUM(CASE type WHEN 'income' THEN amount ELSE -amount END)
            FROM transactions WHERE account_id = accounts.id
          ), 0)
        + COALESCE((
            SELECT SUM(destination_amount)
            FROM transactions WHERE destination_account_id = accounts.id
          ), 0)
        + COALESCE((
            SELECT SUM(debt_amount)
            FROM transactions WHERE debt_account_id = accounts.id
          ), 0) AS balance
      FROM accounts
      ORDER BY name COLLATE NOCASE`);
  }

  /** Creates the account, or updates it if it exists. */
  save(account: Account): Promise<void> {
    return this.database.run(
      `INSERT INTO accounts (id, name, type, currency, opening_balance, credit_limit, closing_day)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         name = excluded.name,
         type = excluded.type,
         currency = excluded.currency,
         opening_balance = excluded.opening_balance,
         credit_limit = excluded.credit_limit,
         closing_day = excluded.closing_day`,
      [
        account.id,
        account.name,
        account.type,
        account.currency,
        account.openingBalance,
        account.creditLimit,
        account.closingDay,
      ],
    );
  }

  /** Tells whether any transaction uses the account, so it cannot be deleted. */
  async isInUse(id: string): Promise<boolean> {
    const rows = await this.database.query(
      `SELECT 1 FROM transactions
         WHERE account_id = ? OR destination_account_id = ? OR debt_account_id = ?
       UNION SELECT 1 FROM recurring_transactions
         WHERE account_id = ? OR destination_account_id = ? OR debt_account_id = ?`,
      [id, id, id, id, id, id],
    );
    return rows.length > 0;
  }

  /** Deletes an account that is not in use. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM accounts WHERE id = ?', [id]);
  }
}
