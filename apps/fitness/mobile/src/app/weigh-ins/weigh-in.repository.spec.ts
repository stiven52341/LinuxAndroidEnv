import { TestBed } from '@angular/core/testing';

import { provideMemoryDatabase } from '../../testing/fixtures';
import { WeighInRepository } from './weigh-in.repository';

const JANUARY = { id: 'z', date: '2026-01-15', weight: 82_000 };
const FEBRUARY = { id: 'a', date: '2026-02-15', weight: 80_500 };

describe('WeighInRepository', () => {
  let weighIns: WeighInRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    weighIns = TestBed.inject(WeighInRepository);
    await weighIns.save(FEBRUARY);
    await weighIns.save(JANUARY);
  });

  it('lists them by day and finds the last one', async () => {
    expect(await weighIns.list()).toEqual([JANUARY, FEBRUARY]);
    expect(await weighIns.findLast()).toEqual(FEBRUARY);
  });

  it('corrects a weigh-in', async () => {
    await weighIns.save({ ...FEBRUARY, weight: 81_000 });

    expect((await weighIns.findLast())?.weight).toBe(81_000);
  });

  it('rejects another one on the same day', async () => {
    await expect(weighIns.save({ ...FEBRUARY, id: 'b' })).rejects.toThrow('already a weight');

    expect(await weighIns.list()).toHaveLength(2);
  });

  it('deletes them', async () => {
    await weighIns.delete(FEBRUARY.id);
    await weighIns.delete(JANUARY.id);

    expect(await weighIns.findLast()).toBeUndefined();
  });
});
