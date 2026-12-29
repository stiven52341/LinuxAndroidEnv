import { FOOD_BUDGET } from '../../testing/fixtures';
import { NamedBudget } from '../budgets/budget';
import { PayPeriod, planPeriod } from './pay-period';

const PAY: PayPeriod = {
  id: 'pay',
  currency: 'EUR',
  amount: 100_000,
  startDate: '2025-12-30',
  endDate: '2026-01-15',
  repeatsMonthly: false,
};
const INTERVAL = { start: PAY.startDate, end: PAY.endDate };

function budget(changes: Partial<NamedBudget>): NamedBudget {
  return { ...FOOD_BUDGET, categoryName: 'Food', repeatsMonthly: false, ...changes };
}

describe('planPeriod', () => {
  it('subtracts the expenses planned inside the period', () => {
    const plan = planPeriod(PAY, INTERVAL, [
      budget({ limit: 30_000, startDate: '2026-01-01', endDate: '2026-01-15' }),
      budget({ limit: 20_000, startDate: '2025-12-30', endDate: '2025-12-30' }),
    ]);

    expect(plan.expenses).toHaveLength(2);
    expect(plan).toMatchObject({ planned: 50_000, left: 50_000 });
  });

  it('includes the repetition of a monthly budget that falls in the period', () => {
    const plan = planPeriod(PAY, INTERVAL, [
      budget({ startDate: '2025-10-01', endDate: '2025-10-15', repeatsMonthly: true }),
    ]);

    expect(plan.expenses.map(({ interval }) => interval)).toEqual([
      { start: '2026-01-01', end: '2026-01-15' },
    ]);
  });

  it('sets apart the expenses that go beyond the period', () => {
    const plan = planPeriod(PAY, INTERVAL, [
      budget({ startDate: '2026-01-01', endDate: '2026-01-31' }),
    ]);

    expect(plan.partialExpenses).toHaveLength(1);
    expect(plan).toMatchObject({ expenses: [], planned: 0, left: PAY.amount });
  });

  it('ignores other days and currencies', () => {
    const plan = planPeriod(PAY, INTERVAL, [
      budget({ startDate: '2026-01-16', endDate: '2026-01-31' }),
      budget({ currency: 'USD' }),
    ]);

    expect(plan).toMatchObject({ expenses: [], partialExpenses: [], left: PAY.amount });
  });

  it('is negative when more is planned than the money available', () => {
    expect(planPeriod(PAY, INTERVAL, [budget({ limit: 100_001 })]).left).toBe(-1);
  });
});
