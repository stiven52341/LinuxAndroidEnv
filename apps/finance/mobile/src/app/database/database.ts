/** Values that can be bound to a SQL statement. */
export type SqlValue = string | number | null;

/** A SQL statement with the values of its `?` placeholders. */
export interface SqlStatement {
  statement: string;
  values: SqlValue[];
}

/** SQL operations the repositories need, independent of the SQLite library in use. */
export abstract class Database {
  /** Returns the rows selected by a query. */
  abstract query<Row>(statement: string, values?: SqlValue[]): Promise<Row[]>;

  /** Runs statements in one transaction: all of them are applied, or none. */
  abstract runAll(statements: SqlStatement[]): Promise<void>;

  /** Runs a script of statements without values, each ended by `;`, in one transaction. */
  abstract runScript(script: string): Promise<void>;

  /** Runs one statement that changes data. */
  run(statement: string, values: SqlValue[] = []): Promise<void> {
    return this.runAll([{ statement, values }]);
  }
}
