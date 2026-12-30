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
  CREATE TABLE profile (
    id TEXT PRIMARY KEY NOT NULL,
    birth_date TEXT NOT NULL,
    height INTEGER NOT NULL CHECK (height > 0),
    height_unit TEXT NOT NULL CHECK (height_unit IN ('cm', 'ft')),
    weight_unit TEXT NOT NULL CHECK (weight_unit IN ('kg', 'lb')),
    weigh_in_frequency TEXT NOT NULL
      CHECK (weigh_in_frequency IN ('weekly', 'biweekly', 'monthly', 'never'))
  );
  CREATE TABLE weigh_ins (
    id TEXT PRIMARY KEY NOT NULL,
    date TEXT NOT NULL,
    weight INTEGER NOT NULL CHECK (weight > 0)
  );
  CREATE INDEX weigh_ins_by_date ON weigh_ins (date);
  CREATE TABLE routines (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    weekdays TEXT NOT NULL CHECK (weekdays NOT GLOB '*[^1-7]*')
  );
  CREATE TABLE routine_exercises (
    id TEXT PRIMARY KEY NOT NULL,
    routine_id TEXT NOT NULL REFERENCES routines (id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    name TEXT NOT NULL,
    sets INTEGER NOT NULL CHECK (sets > 0),
    reps INTEGER NOT NULL CHECK (reps > 0),
    weight INTEGER CHECK (weight > 0)
  );
  CREATE INDEX routine_exercises_by_routine ON routine_exercises (routine_id);
  CREATE TABLE workouts (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('run', 'walk', 'gym', 'other')),
    date TEXT NOT NULL,
    duration INTEGER NOT NULL CHECK (duration > 0),
    distance INTEGER CHECK (distance > 0),
    routine_id TEXT REFERENCES routines (id) ON DELETE SET NULL,
    routine_name TEXT,
    note TEXT NOT NULL,
    CHECK (type <> 'gym' OR distance IS NULL),
    CHECK (type = 'gym' OR routine_name IS NULL)
  );
  CREATE INDEX workouts_by_date ON workouts (date);
  CREATE TABLE workout_exercises (
    id TEXT PRIMARY KEY NOT NULL,
    workout_id TEXT NOT NULL REFERENCES workouts (id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    name TEXT NOT NULL,
    sets INTEGER NOT NULL CHECK (sets > 0),
    reps INTEGER NOT NULL CHECK (reps > 0),
    weight INTEGER CHECK (weight > 0)
  );
  CREATE INDEX workout_exercises_by_workout ON workout_exercises (workout_id);
  CREATE TABLE timer (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    type TEXT NOT NULL CHECK (type IN ('run', 'walk', 'gym', 'other')),
    routine_id TEXT REFERENCES routines (id) ON DELETE SET NULL,
    date TEXT NOT NULL,
    elapsed INTEGER NOT NULL CHECK (elapsed >= 0),
    running_since INTEGER,
    done_exercises TEXT NOT NULL
  );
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
