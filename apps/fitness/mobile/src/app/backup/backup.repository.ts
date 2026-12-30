import { Injectable, inject } from '@angular/core';

import { Database, SqlStatement } from '../database/database';
import { InvalidInputError } from '../shared/form-error';
import { Backup, BackupRow, DAMAGED_BACKUP, SCHEMA_VERSION } from './backup';

/**
 * Tables with data of the user. Each one is after the tables that it refers to. The workout in
 * progress is not one of them: it is only of the device.
 */
export const BACKUP_TABLES = [
  'profile',
  'weigh_ins',
  'routines',
  'routine_exercises',
  'workouts',
  'workout_exercises',
] as const;

interface Column {
  name: string;
  type: string;
}

/** Copies all the data out of the database and back into it. */
@Injectable({ providedIn: 'root' })
export class BackupRepository {
  private readonly database = inject(Database);

  /** Returns a copy of all the data. */
  async create(now: Date = new Date()): Promise<Backup> {
    const tables: Backup['tables'] = {};
    for (const table of BACKUP_TABLES) {
      tables[table] = await this.database.query<BackupRow>(`SELECT * FROM ${table}`);
    }
    return { schemaVersion: SCHEMA_VERSION, createdAt: now.toISOString(), tables };
  }

  /**
   * Replaces all the data with the one of a backup. If anything fails, nothing changes.
   *
   * @throws InvalidInputError if the rows are not the ones of the tables of the app
   */
  async restore(backup: Backup): Promise<void> {
    // The app cannot open its pages without the profile.
    if (rowsOf(backup, 'profile').length !== 1) {
      throw new InvalidInputError(DAMAGED_BACKUP);
    }
    const inserts: SqlStatement[] = [];
    for (const table of BACKUP_TABLES) {
      const columns = await this.columnsOf(table);
      inserts.push(...rowsOf(backup, table).map((row) => toInsert(table, columns, row, backup)));
    }
    const deletions = [...BACKUP_TABLES]
      .reverse()
      .map((table) => ({ statement: `DELETE FROM ${table}`, values: [] }));
    await this.database.runAll([...deletions, ...inserts]);
  }

  private columnsOf(table: string): Promise<Column[]> {
    return this.database.query<Column>('SELECT name, type FROM pragma_table_info(?)', [table]);
  }
}

function rowsOf(backup: Backup, table: string): BackupRow[] {
  const rows = backup.tables[table];
  // Only an older backup can lack a table: one that did not exist yet.
  if (!rows && !isOlder(backup)) {
    throw new InvalidInputError(DAMAGED_BACKUP);
  }
  return rows ?? [];
}

function toInsert(table: string, columns: Column[], row: BackupRow, backup: Backup): SqlStatement {
  // The names go in the statement, so they come from the database and never from the file.
  const present = columns.filter(({ name }) => Object.hasOwn(row, name));
  const isComplete = present.length === columns.length || isOlder(backup);
  const hasUnknown = present.length !== Object.keys(row).length;
  if (!isComplete || hasUnknown || !present.every((column) => isValid(row[column.name], column))) {
    throw new InvalidInputError(DAMAGED_BACKUP);
  }
  return {
    statement: `INSERT INTO ${table} (${present.map(({ name }) => name).join(', ')})
      VALUES (${present.map(() => '?').join(', ')})`,
    values: present.map(({ name }) => row[name]),
  };
}

/** Columns added after an older backup get their default value. */
function isOlder({ schemaVersion }: Backup): boolean {
  return schemaVersion < SCHEMA_VERSION;
}

/** SQLite accepts any type in any column, but a measure must always be an exact integer. */
function isValid(value: unknown, { type }: Column): boolean {
  return (
    value === null || (type === 'INTEGER' ? Number.isSafeInteger(value) : typeof value === 'string')
  );
}
