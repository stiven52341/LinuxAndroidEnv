import { Injectable, InjectionToken, inject } from '@angular/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { Capacitor } from '@capacitor/core';

import { Database, SqlStatement, SqlValue } from './database';
import { migrate } from './migrations';
import { prepareWebStore } from './web-store';

const DATABASE_NAME = 'fitness';
/** Version handled by the plugin. The schema version is handled by `migrate` instead. */
const PLUGIN_VERSION = 1;
const ENCRYPTED = false;
const ENCRYPTION_MODE = 'no-encryption';
const READ_ONLY = false;
const ENFORCE_FOREIGN_KEYS = 'PRAGMA foreign_keys = ON;';
const IN_TRANSACTION = true;

/** Access to the SQLite plugin. */
export const SQLITE_CONNECTION = new InjectionToken<SQLiteConnection>('SQLITE_CONNECTION', {
  providedIn: 'root',
  factory: () => new SQLiteConnection(CapacitorSQLite),
});

/** Tells whether the app runs on a device, where the native plugins are available. */
export const IS_NATIVE_PLATFORM = new InjectionToken<boolean>('IS_NATIVE_PLATFORM', {
  providedIn: 'root',
  factory: () => Capacitor.isNativePlatform(),
});

/** Internal SQLite database of the app, accessed through the Capacitor plugin. */
@Injectable({ providedIn: 'root' })
export class SqliteDatabase extends Database {
  private readonly sqlite = inject(SQLITE_CONNECTION);
  private readonly isNativePlatform = inject(IS_NATIVE_PLATFORM);
  private openConnection?: SQLiteDBConnection;

  /** Opens the database, creating it or updating its schema if needed. */
  async open(): Promise<void> {
    if (!this.isNativePlatform) {
      await prepareWebStore(this.sqlite);
    }
    const connection = await this.obtainConnection();
    await connection.open();
    // SQLite ignores this setting inside a transaction.
    await connection.execute(ENFORCE_FOREIGN_KEYS, !IN_TRANSACTION);
    this.openConnection = connection;
    await migrate(this);
  }

  async query<Row>(statement: string, values: SqlValue[] = []): Promise<Row[]> {
    const result = await this.connection.query(statement, values);
    return (result.values ?? []) as Row[];
  }

  async runAll(statements: SqlStatement[]): Promise<void> {
    await this.connection.executeSet(statements, IN_TRANSACTION);
  }

  async runScript(script: string): Promise<void> {
    await this.connection.execute(script, IN_TRANSACTION);
  }

  private get connection(): SQLiteDBConnection {
    if (!this.openConnection) {
      throw new Error('The local database is not open');
    }
    return this.openConnection;
  }

  private async obtainConnection(): Promise<SQLiteDBConnection> {
    // A web view reload loses the JavaScript connections but not the native ones. This check
    // closes the leftovers, which would otherwise make createConnection fail.
    const consistent = (await this.sqlite.checkConnectionsConsistency()).result;
    const exists = (await this.sqlite.isConnection(DATABASE_NAME, READ_ONLY)).result;
    if (consistent && exists) {
      return this.sqlite.retrieveConnection(DATABASE_NAME, READ_ONLY);
    }
    return this.sqlite.createConnection(
      DATABASE_NAME,
      ENCRYPTED,
      ENCRYPTION_MODE,
      PLUGIN_VERSION,
      READ_ONLY,
    );
  }
}
