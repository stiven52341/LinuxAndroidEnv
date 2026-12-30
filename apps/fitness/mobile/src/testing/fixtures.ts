import { TestBed } from '@angular/core/testing';

import { Database } from '../app/database/database';
import { Profile } from '../app/profile/profile';
import { Routine } from '../app/routines/routine';
import { Workout } from '../app/workouts/workout';
import { MemoryDatabase } from './memory-database';

export const PROFILE: Profile = {
  birthDate: '1998-05-10',
  height: 1_750,
  heightUnit: 'cm',
  weightUnit: 'kg',
  weighInFrequency: 'monthly',
};

/** Routine of Mondays and Thursdays. */
export const LEGS: Routine = {
  id: 'legs',
  name: 'Legs',
  weekdays: [1, 4],
  exercises: [
    { id: 'squat', name: 'Squat', sets: 4, reps: 8, weight: 61_250 },
    { id: 'lunge', name: 'Lunge', sets: 3, reps: 12, weight: null },
  ],
};

/** Run of 5 km in 27:30, with the given changes. */
export function run(changes: Partial<Workout> = {}): Workout {
  return {
    id: crypto.randomUUID(),
    type: 'run',
    date: '2026-03-15',
    duration: 1_650,
    distance: 5_000,
    routineId: null,
    routineName: null,
    note: '',
    exercises: [],
    ...changes,
  };
}

/** Configures the injector with an empty in-memory database and returns it. */
export async function provideMemoryDatabase(): Promise<MemoryDatabase> {
  const database = await MemoryDatabase.create();
  TestBed.configureTestingModule({ providers: [{ provide: Database, useValue: database }] });
  return database;
}
