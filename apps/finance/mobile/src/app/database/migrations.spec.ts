import { FOOD_ID } from '../../testing/fixtures';
import { MemoryDatabase } from '../../testing/memory-database';
import { firstDay, lastDay, monthOf, today } from '../shared/dates';
import { MIGRATIONS, migrate } from './migrations';

describe('migrate', () => {
  it('applies only the migrations that are missing', async () => {
    const database = new MemoryDatabase();
    const first = 'CREATE TABLE item (name TEXT);';

    await migrate(database, [first]);
    await migrate(database, [first, "INSERT INTO item VALUES ('second');"]);
    await migrate(database, [first, "INSERT INTO item VALUES ('second');"]);

    expect(await database.query('SELECT name FROM item')).toHaveLength(1);
  });

  it('applies nothing from a migration that fails', async () => {
    const database = new MemoryDatabase();

    await expect(
      migrate(database, ['CREATE TABLE item (name TEXT); INSERT INTO missing VALUES (1);']),
    ).rejects.toThrow();

    await migrate(database, ['CREATE TABLE item (name TEXT);']);
    expect(await database.query('SELECT name FROM item')).toEqual([]);
  });

  it('keeps the accounts created before they had a type', async () => {
    const database = new MemoryDatabase();
    await migrate(database, MIGRATIONS.slice(0, 1));
    await database.run(
      'INSERT INTO accounts (id, name, currency, opening_balance) VALUES (?, ?, ?, ?)',
      ['old', 'Old', 'DOP', 500],
    );

    await migrate(database);

    expect(await database.query('SELECT * FROM accounts')).toMatchObject([
      { id: 'old', name: 'Old', currency: 'DOP', opening_balance: 500, type: 'other' },
    ]);
  });

  it('turns the budgets that had no dates into monthly ones', async () => {
    const database = new MemoryDatabase();
    await migrate(database, MIGRATIONS.slice(0, 2));
    await database.run(
      'INSERT INTO budgets (id, category_id, currency, monthly_limit) VALUES (?, ?, ?, ?)',
      ['old', FOOD_ID, 'DOP', 500],
    );

    await migrate(database);

    const month = monthOf(today());
    expect(await database.query('SELECT * FROM budgets')).toMatchObject([
      {
        id: 'old',
        amount_limit: 500,
        start_date: firstDay(month),
        end_date: lastDay(month),
        repeats_monthly: 1,
        label: '',
      },
    ]);
  });
});
