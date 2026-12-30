import { Database } from './database';

/**
 * Schema changes in order; the version of each one is its position, starting at 1.
 * Never edit a released migration: add a new one.
 *
 * Backups of older versions are restored into the current schema. A new column needs a default value
 * or to accept NULL, and one that is renamed or removed must be converted in `BackupRepository`.
 */
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE accounts (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    currency TEXT NOT NULL,
    opening_balance INTEGER NOT NULL
  );
  CREATE TABLE categories (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('expense', 'income'))
  );
  CREATE TABLE transactions (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('expense', 'income', 'transfer')),
    account_id TEXT NOT NULL REFERENCES accounts (id),
    category_id TEXT REFERENCES categories (id),
    destination_account_id TEXT REFERENCES accounts (id),
    amount INTEGER NOT NULL CHECK (amount > 0),
    destination_amount INTEGER CHECK (destination_amount > 0),
    date TEXT NOT NULL,
    note TEXT NOT NULL,
    CHECK ((type = 'transfer') = (category_id IS NULL)),
    CHECK ((type = 'transfer') = (destination_account_id IS NOT NULL)),
    CHECK ((type = 'transfer') = (destination_amount IS NOT NULL)),
    CHECK (destination_account_id IS NULL OR destination_account_id <> account_id)
  );
  CREATE INDEX transactions_by_date ON transactions (date);
  CREATE INDEX transactions_by_account ON transactions (account_id);
  CREATE INDEX transactions_by_destination ON transactions (destination_account_id);
  CREATE TABLE budgets (
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories (id),
    currency TEXT NOT NULL,
    monthly_limit INTEGER NOT NULL CHECK (monthly_limit > 0),
    UNIQUE (category_id, currency)
  );
  CREATE TABLE recurring_transactions (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('expense', 'income', 'transfer')),
    account_id TEXT NOT NULL REFERENCES accounts (id),
    category_id TEXT REFERENCES categories (id),
    destination_account_id TEXT REFERENCES accounts (id),
    amount INTEGER NOT NULL CHECK (amount > 0),
    destination_amount INTEGER CHECK (destination_amount > 0),
    note TEXT NOT NULL,
    frequency TEXT NOT NULL CHECK (frequency IN ('weekly', 'monthly', 'yearly')),
    start_date TEXT NOT NULL,
    created_occurrences INTEGER NOT NULL DEFAULT 0
  );
  INSERT INTO categories (id, name, type) VALUES
    ('5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0001', 'Food', 'expense'),
    ('5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0002', 'Housing', 'expense'),
    ('5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0003', 'Transport', 'expense'),
    ('5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0004', 'Health', 'expense'),
    ('5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0005', 'Leisure', 'expense'),
    ('5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0006', 'Other expenses', 'expense'),
    ('5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0007', 'Salary', 'income'),
    ('5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0008', 'Other income', 'income');
  `,
  `
  ALTER TABLE accounts ADD COLUMN type TEXT NOT NULL DEFAULT 'other';
  `,
  // Rebuilds the table because SQLite cannot remove its UNIQUE constraint. The budgets that
  // existed were monthly.
  `
  CREATE TABLE new_budgets (
    id TEXT PRIMARY KEY NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories (id),
    currency TEXT NOT NULL,
    amount_limit INTEGER NOT NULL CHECK (amount_limit > 0),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL CHECK (end_date >= start_date),
    repeats_monthly INTEGER NOT NULL CHECK (repeats_monthly IN (0, 1))
  );
  INSERT INTO new_budgets (id, category_id, currency, amount_limit, start_date, end_date,
    repeats_monthly)
  SELECT id, category_id, currency, monthly_limit,
    date('now', 'localtime', 'start of month'),
    date('now', 'localtime', 'start of month', '+1 month', '-1 day'),
    1
  FROM budgets;
  DROP TABLE budgets;
  ALTER TABLE new_budgets RENAME TO budgets;
  `,
  `
  CREATE TABLE pay_periods (
    id TEXT PRIMARY KEY NOT NULL,
    currency TEXT NOT NULL,
    amount INTEGER NOT NULL CHECK (amount > 0),
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL CHECK (end_date >= start_date),
    repeats_monthly INTEGER NOT NULL CHECK (repeats_monthly IN (0, 1))
  );
  `,
  `
  ALTER TABLE budgets ADD COLUMN label TEXT NOT NULL DEFAULT '';
  `,
  `
  CREATE TABLE payments (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL CHECK (end_date >= start_date),
    repeats_monthly INTEGER NOT NULL CHECK (repeats_monthly IN (0, 1)),
    remind_days_before INTEGER NOT NULL CHECK (remind_days_before >= 0)
  );
  CREATE TABLE paid_payments (
    payment_id TEXT NOT NULL REFERENCES payments (id),
    due_month TEXT NOT NULL,
    PRIMARY KEY (payment_id, due_month)
  );
  `,
  `
  ALTER TABLE paid_payments
    ADD COLUMN transaction_id TEXT REFERENCES transactions (id) ON DELETE SET NULL;
  `,
  `
  ALTER TABLE accounts ADD COLUMN credit_limit INTEGER CHECK (credit_limit > 0);
  ALTER TABLE accounts ADD COLUMN closing_day INTEGER CHECK (closing_day BETWEEN 1 AND 31);
  `,
  `
  ALTER TABLE transactions
    ADD COLUMN budget_id TEXT REFERENCES budgets (id) ON DELETE SET NULL;
  ALTER TABLE recurring_transactions
    ADD COLUMN budget_id TEXT REFERENCES budgets (id) ON DELETE SET NULL;
  CREATE INDEX transactions_by_budget ON transactions (budget_id);
  `,
  `
  ALTER TABLE transactions ADD COLUMN debt_account_id TEXT REFERENCES accounts (id);
  ALTER TABLE transactions ADD COLUMN debt_amount INTEGER CHECK (debt_amount > 0);
  ALTER TABLE recurring_transactions ADD COLUMN debt_account_id TEXT REFERENCES accounts (id);
  ALTER TABLE recurring_transactions ADD COLUMN debt_amount INTEGER CHECK (debt_amount > 0);
  CREATE INDEX transactions_by_debt ON transactions (debt_account_id);
  `,
];

/** Applies the migrations the database does not have yet. */
export async function migrate(
  database: Database,
  migrations: readonly string[] = MIGRATIONS,
): Promise<void> {
  // The SQLite plugin manages PRAGMA user_version itself, so the version needs its own table.
  await database.runScript(
    'CREATE TABLE IF NOT EXISTS schema_migrations (version INTEGER PRIMARY KEY NOT NULL);',
  );
  const [{ version }] = await database.query<{ version: number }>(
    'SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations',
  );
  for (let index = version; index < migrations.length; index++) {
    await database.runScript(
      `${migrations[index]}\nINSERT INTO schema_migrations (version) VALUES (${index + 1});`,
    );
  }
}
