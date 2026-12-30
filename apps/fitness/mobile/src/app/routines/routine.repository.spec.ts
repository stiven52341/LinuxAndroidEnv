import { TestBed } from '@angular/core/testing';

import { LEGS, provideMemoryDatabase } from '../../testing/fixtures';
import { MemoryDatabase } from '../../testing/memory-database';
import { describeWeekdays } from './routine';
import { RoutineRepository } from './routine.repository';

describe('RoutineRepository', () => {
  let database: MemoryDatabase;
  let routines: RoutineRepository;

  beforeEach(async () => {
    database = await provideMemoryDatabase();
    routines = TestBed.inject(RoutineRepository);
    await routines.save(LEGS);
  });

  it('keeps the order of the exercises', async () => {
    const changed = { ...LEGS, weekdays: [], exercises: [...LEGS.exercises].reverse() };
    await routines.save(changed);

    expect(await routines.find(LEGS.id)).toEqual(changed);
  });

  it('lists each routine with its own exercises, by name', async () => {
    await routines.save({ id: 'arms', name: 'arms', weekdays: [7, 2], exercises: [] });

    expect(await routines.list()).toEqual([
      { id: 'arms', name: 'arms', weekdays: [2, 7], exercises: [] },
      LEGS,
    ]);
  });

  it('deletes a routine with its exercises', async () => {
    await routines.delete(LEGS.id);

    expect(await routines.list()).toEqual([]);
    expect(await database.query('SELECT * FROM routine_exercises')).toEqual([]);
  });
});

describe('describeWeekdays', () => {
  it('names the days', () => {
    expect(describeWeekdays([1, 4])).toBe('Mon, Thu');
    expect(describeWeekdays([1, 2, 3, 4, 5, 6, 7])).toBe('Every day');
    expect(describeWeekdays([])).toBe('Any day');
  });
});
