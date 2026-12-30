import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { InvalidInputError } from '../shared/form-error';
import { WeighIn } from './weigh-in';

/** Stores the weight of the user over time. */
@Injectable({ providedIn: 'root' })
export class WeighInRepository {
  private readonly database = inject(Database);

  /** All the weigh-ins, from the oldest one. */
  list(): Promise<WeighIn[]> {
    return this.database.query<WeighIn>(
      // Once devices sync, two of them could have a weigh-in on the same day.
      'SELECT id, date, weight FROM weigh_ins ORDER BY date, id',
    );
  }

  /** The most recent weigh-in, if there is any. */
  async findLast(): Promise<WeighIn | undefined> {
    const [last] = await this.database.query<WeighIn>(
      'SELECT id, date, weight FROM weigh_ins ORDER BY date DESC, id DESC LIMIT 1',
    );
    return last;
  }

  /**
   * Creates the weigh-in or replaces it.
   *
   * @throws InvalidInputError if there is another one on the same day
   */
  async save({ id, date, weight }: WeighIn): Promise<void> {
    const others = await this.database.query('SELECT 1 FROM weigh_ins WHERE date = ? AND id <> ?', [
      date,
      id,
    ]);
    if (others.length > 0) {
      throw new InvalidInputError('There is already a weight on this day. Edit that one instead');
    }
    await this.database.run(
      `INSERT INTO weigh_ins (id, date, weight) VALUES (?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET date = excluded.date, weight = excluded.weight`,
      [id, date, weight],
    );
  }

  /** Deletes a weigh-in. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM weigh_ins WHERE id = ?', [id]);
  }
}
