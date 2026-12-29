import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { MIGRATIONS } from './migrations';
import { IS_NATIVE_PLATFORM, SQLITE_CONNECTION, SqliteDatabase } from './sqlite-database';

describe('SqliteDatabase', () => {
  const connection = {
    open: vi.fn(),
    execute: vi.fn(),
    executeSet: vi.fn(),
    query: vi.fn(),
  };
  const sqlite = {
    checkConnectionsConsistency: vi.fn(),
    isConnection: vi.fn(),
    createConnection: vi.fn(),
    retrieveConnection: vi.fn(),
  };
  let database: SqliteDatabase;

  beforeEach(() => {
    vi.resetAllMocks();
    connection.query.mockResolvedValue({ values: [{ version: MIGRATIONS.length }] });
    sqlite.checkConnectionsConsistency.mockResolvedValue({ result: false });
    sqlite.isConnection.mockResolvedValue({ result: false });
    sqlite.createConnection.mockResolvedValue(connection);
    sqlite.retrieveConnection.mockResolvedValue(connection);
    TestBed.configureTestingModule({
      providers: [
        { provide: SQLITE_CONNECTION, useValue: sqlite },
        { provide: IS_NATIVE_PLATFORM, useValue: true },
      ],
    });
    database = TestBed.inject(SqliteDatabase);
  });

  it('enforces foreign keys outside a transaction', async () => {
    await database.open();

    expect(connection.execute).toHaveBeenCalledWith('PRAGMA foreign_keys = ON;', false);
  });

  it('reuses an existing connection', async () => {
    sqlite.checkConnectionsConsistency.mockResolvedValue({ result: true });
    sqlite.isConnection.mockResolvedValue({ result: true });

    await database.open();

    expect(sqlite.createConnection).not.toHaveBeenCalled();
    expect(connection.open).toHaveBeenCalledOnce();
  });

  it('runs changes in a transaction', async () => {
    await database.open();
    await database.run('DELETE FROM accounts WHERE id = ?', ['wallet']);

    expect(connection.executeSet).toHaveBeenCalledWith(
      [{ statement: 'DELETE FROM accounts WHERE id = ?', values: ['wallet'] }],
      true,
    );
  });

  it('rejects queries before it is open', async () => {
    await expect(database.query('SELECT 1')).rejects.toThrow('not open');
  });
});
