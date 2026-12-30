import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { readExercises, replaceExercises } from '../exercises/exercise-rows';
import { Routine } from './routine';

interface RoutineRow {
  id: string;
  name: string;
  /** One digit for each day, in order. */
  weekdays: string;
}

/** Stores the routines with their exercises. */
@Injectable({ providedIn: 'root' })
export class RoutineRepository {
  private readonly database = inject(Database);

  /** All the routines by name. */
  async list(): Promise<Routine[]> {
    const rows = await this.database.query<RoutineRow>(
      'SELECT id, name, weekdays FROM routines ORDER BY name COLLATE NOCASE, id',
    );
    const ids = rows.map(({ id }) => id);
    const exercises = await readExercises(this.database, 'routine_exercises', ids);
    return rows.map(({ id, name, weekdays }) => ({
      id,
      name,
      weekdays: Array.from(weekdays, Number),
      exercises: exercises.get(id) ?? [],
    }));
  }

  /** The routine with an id, if it exists. */
  async find(id: string): Promise<Routine | undefined> {
    return (await this.list()).find((routine) => routine.id === id);
  }

  /** Creates the routine or replaces it. */
  save({ id, name, weekdays, exercises }: Routine): Promise<void> {
    return this.database.runAll([
      {
        statement: `INSERT INTO routines (id, name, weekdays) VALUES (?, ?, ?)
          ON CONFLICT (id) DO UPDATE SET name = excluded.name, weekdays = excluded.weekdays`,
        values: [id, name, [...weekdays].sort().join('')],
      },
      ...replaceExercises('routine_exercises', id, exercises),
    ]);
  }

  /** Deletes a routine. The workouts done with it are kept. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM routines WHERE id = ?', [id]);
  }
}
