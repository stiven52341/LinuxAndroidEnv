import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { Profile } from './profile';

/** There is only one profile, with the same id on every device so that they do not duplicate it. */
const PROFILE_ID = 'b1d8a4a2-6c0e-4c55-9d7e-2f6a7c3e0001';

/** Stores what the app knows about the user. */
@Injectable({ providedIn: 'root' })
export class ProfileRepository {
  private readonly database = inject(Database);

  /** The profile, or nothing if the user has not started yet. */
  async find(): Promise<Profile | undefined> {
    const [profile] = await this.database.query<Profile>(
      `SELECT birth_date AS birthDate, height, height_unit AS heightUnit,
         weight_unit AS weightUnit, weigh_in_frequency AS weighInFrequency
       FROM profile WHERE id = ?`,
      [PROFILE_ID],
    );
    return profile;
  }

  /**
   * The profile. Pages use it because they only open once it exists.
   *
   * @throws Error if it does not exist
   */
  async get(): Promise<Profile> {
    const profile = await this.find();
    if (!profile) {
      throw new Error('There is no profile yet');
    }
    return profile;
  }

  /** Creates the profile or replaces it. */
  save(profile: Profile): Promise<void> {
    return this.database.run(
      `INSERT INTO profile (id, birth_date, height, height_unit, weight_unit, weigh_in_frequency)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET birth_date = excluded.birth_date, height = excluded.height,
         height_unit = excluded.height_unit, weight_unit = excluded.weight_unit,
         weigh_in_frequency = excluded.weigh_in_frequency`,
      [
        PROFILE_ID,
        profile.birthDate,
        profile.height,
        profile.heightUnit,
        profile.weightUnit,
        profile.weighInFrequency,
      ],
    );
  }
}
