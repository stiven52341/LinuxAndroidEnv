import { Database, SqlStatement, SqlValue } from '../app/database/database';
import { migrate } from '../app/database/migrations';

interface NodeDatabase {
  exec(script: string): void;
  prepare(statement: string): {
    all(...values: SqlValue[]): unknown[];
    run(...values: SqlValue[]): unknown;
  };
}

declare const process: {
  getBuiltinModule(name: 'node:sqlite'): { DatabaseSync: new (path: string) => NodeDatabase };
};

/** Real SQLite database in memory, so that the tests check the SQL itself. */
export class MemoryDatabase extends Database {
  private readonly sqlite = new (process.getBuiltinModule('node:sqlite').DatabaseSync)(':memory:');

  /** Creates a database with the current schema. */
  static async create(): Promise<MemoryDatabase> {
    const database = new MemoryDatabase();
    await migrate(database);
    return database;
  }

  async query<Row>(statement: string, values: SqlValue[] = []): Promise<Row[]> {
    return this.sqlite.prepare(statement).all(...values) as Row[];
  }

  async runAll(statements: SqlStatement[]): Promise<void> {
    this.inTransaction(() => {
      for (const { statement, values } of statements) {
        this.sqlite.prepare(statement).run(...values);
      }
    });
  }

  async runScript(script: string): Promise<void> {
    this.inTransaction(() => this.sqlite.exec(script));
  }

  private inTransaction(action: () => void): void {
    this.sqlite.exec('BEGIN');
    try {
      action();
      this.sqlite.exec('COMMIT');
    } catch (error) {
      this.sqlite.exec('ROLLBACK');
      throw error;
    }
  }
}
