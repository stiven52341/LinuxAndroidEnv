import { Injectable, inject } from '@angular/core';

import { Database, SqlStatement, SqlValue } from '../database/database';
import { readExercises, replaceExercises } from '../exercises/exercise-rows';
import { DELETE_TIMER } from '../timer/timer.repository';
import { Workout } from './workout';

/** Stores the workouts with their exercises. */
@Injectable({ providedIn: 'root' })
export class WorkoutRepository {
  private readonly database = inject(Database);

  /** Workouts between two days, both included, from the most recent one. */
  list(start: string, end: string): Promise<Workout[]> {
    return this.query('WHERE date BETWEEN ? AND ?', [start, end]);
  }

  /** The workout with an id, if it exists. */
  async find(id: string): Promise<Workout | undefined> {
    return (await this.query('WHERE id = ?', [id]))[0];
  }

  /** Creates the workout or replaces it. */
  save(workout: Workout): Promise<void> {
    return this.database.runAll(toStatements(workout));
  }

  /** Saves the workout that was being timed and clears the timer in the same step. */
  saveTimed(workout: Workout): Promise<void> {
    return this.database.runAll([...toStatements(workout), DELETE_TIMER]);
  }

  /** Deletes a workout. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM workouts WHERE id = ?', [id]);
  }

  private async query(condition: string, values: SqlValue[]): Promise<Workout[]> {
    const rows = await this.database.query<Omit<Workout, 'exercises'>>(
      `SELECT id, type, date, duration, distance, routine_id AS routineId,
         routine_name AS routineName, note
       FROM workouts ${condition} ORDER BY date DESC, rowid DESC`,
      values,
    );
    const ids = rows.map(({ id }) => id);
    const exercises = await readExercises(this.database, 'workout_exercises', ids);
    return rows.map((row) => ({ ...row, exercises: exercises.get(row.id) ?? [] }));
  }
}

function toStatements(workout: Workout): SqlStatement[] {
  const { id, type, date, duration, distance, routineId, routineName, note, exercises } = workout;
  return [
    {
      statement: `INSERT INTO workouts
          (id, type, date, duration, distance, routine_id, routine_name, note)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET type = excluded.type, date = excluded.date,
          duration = excluded.duration, distance = excluded.distance,
          routine_id = excluded.routine_id, routine_name = excluded.routine_name,
          note = excluded.note`,
      values: [id, type, date, duration, distance, routineId, routineName, note],
    },
    ...replaceExercises('workout_exercises', id, exercises),
  ];
}
