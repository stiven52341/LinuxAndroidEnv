import { Database, SqlStatement } from '../database/database';
import { Exercise } from './exercise';

/** Tables with the exercises of something, and the column with its id. */
const OWNER_COLUMNS = {
  routine_exercises: 'routine_id',
  workout_exercises: 'workout_id',
} as const;

type ExerciseTable = keyof typeof OWNER_COLUMNS;

interface ExerciseRow extends Exercise {
  ownerId: string;
}

/** Statements that replace the exercises of a routine or a workout. */
export function replaceExercises(
  table: ExerciseTable,
  ownerId: string,
  exercises: Exercise[],
): SqlStatement[] {
  const owner = OWNER_COLUMNS[table];
  return [
    { statement: `DELETE FROM ${table} WHERE ${owner} = ?`, values: [ownerId] },
    ...exercises.map(({ id, name, sets, reps, weight }, position) => ({
      statement: `INSERT INTO ${table} (id, ${owner}, position, name, sets, reps, weight)
        VALUES (?, ?, ?, ?, ?, ?, ?)`,
      values: [id, ownerId, position, name, sets, reps, weight],
    })),
  ];
}

/** Exercises of some routines or workouts in order, by the id of each one. */
export async function readExercises(
  database: Database,
  table: ExerciseTable,
  ownerIds: string[],
): Promise<Map<string, Exercise[]>> {
  const exercises = new Map<string, Exercise[]>(ownerIds.map((id) => [id, []]));
  if (ownerIds.length === 0) {
    return exercises;
  }
  const rows = await database.query<ExerciseRow>(
    `SELECT id, ${OWNER_COLUMNS[table]} AS ownerId, name, sets, reps, weight FROM ${table}
     WHERE ${OWNER_COLUMNS[table]} IN (${ownerIds.map(() => '?').join(', ')})
     ORDER BY position`,
    ownerIds,
  );
  for (const { ownerId, ...exercise } of rows) {
    exercises.get(ownerId)?.push(exercise);
  }
  return exercises;
}
