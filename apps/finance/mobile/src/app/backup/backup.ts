import { SqlValue } from '../database/database';
import { MIGRATIONS } from '../database/migrations';
import { InvalidInputError } from '../shared/form-error';

const FORMAT = 'linuxandroidenv.finance.backup';
const NOT_A_BACKUP = 'This file is not a Finance backup';
const NEWER_VERSION = 'This backup is from a newer version of Finance. Update the app first';

/** Problem of a backup whose content is not what the app writes. */
export const DAMAGED_BACKUP = 'This backup is damaged and cannot be restored';

/** Version of the schema of this app, which is also the one of the backups it creates. */
export const SCHEMA_VERSION = MIGRATIONS.length;

/** Row of a table: the value of each column. */
export type BackupRow = Record<string, SqlValue>;

/** All the data of the app at one moment. */
export interface Backup {
  schemaVersion: number;
  /** Moment of creation, in ISO 8601. */
  createdAt: string;
  tables: Record<string, BackupRow[]>;
}

/** Name proposed for the file of a backup created on a day. */
export function backupFileName(date: string): string {
  return `finance-backup-${date}.json`;
}

/** Text of the file of a backup. */
export function formatBackup(backup: Backup): string {
  return JSON.stringify({ format: FORMAT, ...backup });
}

/**
 * Reads the text of a file. The rows are only checked when they are restored.
 *
 * @throws InvalidInputError if it is not a backup that this version can restore
 */
export function parseBackup(text: string): Backup {
  const content = parseJson(text);
  if (!isObject(content) || content['format'] !== FORMAT) {
    throw new InvalidInputError(NOT_A_BACKUP);
  }
  const { schemaVersion, createdAt, tables } = content;
  if (
    !Number.isInteger(schemaVersion) ||
    typeof createdAt !== 'string' ||
    Number.isNaN(Date.parse(createdAt)) ||
    !isObject(tables) ||
    !Object.values(tables).every((rows) => Array.isArray(rows) && rows.every(isObject))
  ) {
    throw new InvalidInputError(DAMAGED_BACKUP);
  }
  if ((schemaVersion as number) > SCHEMA_VERSION) {
    throw new InvalidInputError(NEWER_VERSION);
  }
  return {
    schemaVersion: schemaVersion as number,
    createdAt,
    tables: tables as Record<string, BackupRow[]>,
  };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new InvalidInputError(NOT_A_BACKUP);
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
