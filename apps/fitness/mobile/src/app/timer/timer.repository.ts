import { Injectable, inject } from '@angular/core';

import { Database, SqlStatement } from '../database/database';
import { Timer } from './timer';

interface TimerRow extends Omit<Timer, 'doneExercises'> {
  doneExercises: string;
}

/** Statement that clears the timer, to run it together with others. */
export const DELETE_TIMER: SqlStatement = { statement: 'DELETE FROM timer', values: [] };

/** Stores the workout in progress. There is only one, and it is only of this device. */
@Injectable({ providedIn: 'root' })
export class TimerRepository {
  private readonly database = inject(Database);

  /** The workout in progress, if there is any. */
  async find(): Promise<Timer | undefined> {
    const [row] = await this.database.query<TimerRow>(
      `SELECT type, routine_id AS routineId, date, elapsed, running_since AS runningSince,
         done_exercises AS doneExercises
       FROM timer`,
    );
    return row && { ...row, doneExercises: JSON.parse(row.doneExercises) };
  }

  /** Creates the workout in progress or replaces it. */
  save({ type, routineId, date, elapsed, runningSince, doneExercises }: Timer): Promise<void> {
    return this.database.run(
      `INSERT OR REPLACE INTO timer
         (id, type, routine_id, date, elapsed, running_since, done_exercises)
       VALUES (1, ?, ?, ?, ?, ?, ?)`,
      [type, routineId, date, elapsed, runningSince, JSON.stringify(doneExercises)],
    );
  }

  /** Discards the workout in progress. */
  delete(): Promise<void> {
    return this.database.runAll([DELETE_TIMER]);
  }
}
