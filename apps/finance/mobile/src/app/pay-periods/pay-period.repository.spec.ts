import { TestBed } from '@angular/core/testing';

import { FOOD_BUDGET, provideMemoryDatabase } from '../../testing/fixtures';
import { BudgetRepository } from '../budgets/budget.repository';
import { PayPeriod } from './pay-period';
import { PayPeriodRepository } from './pay-period.repository';

const PAY: PayPeriod = {
  id: 'pay',
  currency: 'EUR',
  amount: 100_000,
  startDate: '2025-12-30',
  endDate: '2026-01-15',
  repeatsMonthly: true,
};

describe('PayPeriodRepository', () => {
  let periods: PayPeriodRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    periods = TestBed.inject(PayPeriodRepository);
    await TestBed.inject(BudgetRepository).save({ ...FOOD_BUDGET, limit: 40_000 });
    await periods.save(PAY);
  });

  it('lists the plans that touch a month, in order', async () => {
    const plans = await periods.listPlans('2026-01');

    expect(plans.map(({ interval, left }) => [interval.start, interval.end, left])).toEqual([
      ['2025-12-30', '2026-01-15', 60_000],
      ['2026-01-30', '2026-02-15', 60_000],
    ]);
  });

  it('finds the plan of one repetition by its first day', async () => {
    expect((await periods.findPlan(PAY.id, '2026-01-30'))?.interval.end).toBe('2026-02-15');
    expect(await periods.findPlan(PAY.id, '2026-01-31')).toBeUndefined();
    expect(await periods.findPlan('missing', '2026-01-30')).toBeUndefined();
  });

  it('updates and deletes a pay period', async () => {
    await periods.save({ ...PAY, amount: 5, repeatsMonthly: false });
    expect(await periods.find(PAY.id)).toMatchObject({ amount: 5, repeatsMonthly: false });

    await periods.delete(PAY.id);
    expect(await periods.list()).toEqual([]);
  });
});
