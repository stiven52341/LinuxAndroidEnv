import { TestBed } from '@angular/core/testing';

import { LEGS, PROFILE, provideMemoryDatabase, run } from '../../testing/fixtures';
import { MemoryDatabase } from '../../testing/memory-database';
import { ProfileRepository } from '../profile/profile.repository';
import { RoutineRepository } from '../routines/routine.repository';
import { InvalidInputError } from '../shared/form-error';
import { startTimer } from '../timer/timer';
import { TimerRepository } from '../timer/timer.repository';
import { WeighInRepository } from '../weigh-ins/weigh-in.repository';
import { WorkoutRepository } from '../workouts/workout.repository';
import { Backup, SCHEMA_VERSION, formatBackup, parseBackup } from './backup';
import { BACKUP_TABLES, BackupRepository } from './backup.repository';

describe('BackupRepository', () => {
  let database: MemoryDatabase;
  let backups: BackupRepository;

  beforeEach(async () => {
    database = await provideMemoryDatabase();
    backups = TestBed.inject(BackupRepository);
    await TestBed.inject(ProfileRepository).save(PROFILE);
    await TestBed.inject(WeighInRepository).save({ id: 'a', date: '2026-01-15', weight: 80_500 });
    await TestBed.inject(RoutineRepository).save(LEGS);
    const workouts = TestBed.inject(WorkoutRepository);
    await workouts.save(run({ note: "Mom's 🎁" }));
    await workouts.save(
      run({
        type: 'gym',
        distance: null,
        routineId: LEGS.id,
        routineName: LEGS.name,
        exercises: LEGS.exercises,
      }),
    );
  });

  /** Backup of the data above, changed as a damaged or older file would be. */
  async function changedBackup(change: (backup: Backup) => void): Promise<Backup> {
    const backup = await backups.create();
    change(backup);
    return backup;
  }

  it('includes every table with data of the user', async () => {
    const tables = await database.query<{ name: string }>(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND name NOT IN ('schema_migrations', 'timer')`,
    );

    expect([...BACKUP_TABLES].sort()).toEqual(tables.map(({ name }) => name).sort());
  });

  it('replaces the data with the one of the file', async () => {
    const backup = await backups.create();
    await TestBed.inject(ProfileRepository).save({ ...PROFILE, height: 1_800 });
    await TestBed.inject(RoutineRepository).delete(LEGS.id);
    await TestBed.inject(WorkoutRepository).save(run());

    await backups.restore(parseBackup(formatBackup(backup)));

    expect((await backups.create()).tables).toEqual(backup.tables);
  });

  it('restores into an app without data', async () => {
    const backup = await backups.create();
    await database.runScript(
      [...BACKUP_TABLES]
        .reverse()
        .map((table) => `DELETE FROM ${table};`)
        .join('\n'),
    );

    await backups.restore(backup);

    expect((await backups.create()).tables).toEqual(backup.tables);
  });

  it('keeps the time of the workout in progress', async () => {
    const timers = TestBed.inject(TimerRepository);
    const timer = startTimer('gym', LEGS.id, new Date());
    await timers.save(timer);

    await backups.restore(await backups.create());

    expect(await timers.find()).toEqual({ ...timer, routineId: null });
  });

  it('gives the default value to what an older backup does not have', async () => {
    const backup = await changedBackup((older) => {
      older.schemaVersion = SCHEMA_VERSION - 1;
      older.tables['routine_exercises'].forEach((row) => delete row['weight']);
      delete older.tables['weigh_ins'];
    });

    await backups.restore(backup);

    const { tables } = await backups.create();
    expect(tables['routine_exercises'].map((row) => row['weight'])).toEqual([null, null]);
    expect(tables['weigh_ins']).toEqual([]);
  });

  it.each<[string, (backup: Backup) => void]>([
    ['a missing table', ({ tables }) => delete tables['workouts']],
    ['no profile', ({ tables }) => (tables['profile'] = [])],
    ['a missing column', ({ tables }) => delete tables['routines'][0]['name']],
    ['an unknown column', ({ tables }) => (tables['routines'][0]['id) --'] = 1)],
    ['a weight with decimals', ({ tables }) => (tables['weigh_ins'][0]['weight'] = 0.5)],
    ['text instead of a weight', ({ tables }) => (tables['weigh_ins'][0]['weight'] = '5')],
  ])('rejects a backup with %s', async (_, damage) => {
    const { tables } = await backups.create();

    await expect(backups.restore(await changedBackup(damage))).rejects.toThrow(InvalidInputError);

    expect((await backups.create()).tables).toEqual(tables);
  });

  it('changes nothing if a record refers to one that is not in the backup', async () => {
    const { tables } = await backups.create();
    const backup = await changedBackup((damaged) => (damaged.tables['routines'] = []));

    await expect(backups.restore(backup)).rejects.toThrow();

    expect((await backups.create()).tables).toEqual(tables);
  });
});
