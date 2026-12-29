import { Budget, NamedBudget } from '../budgets/budget';
import { addAmounts, subtractAmounts } from '../shared/money';
import { Interval, Schedule, contains, intervalsWithin } from '../shared/schedule';

/** Money the user will have for some days, such as the pay of half a month. */
export interface PayPeriod extends Schedule {
  id: string;
  currency: string;
  /** Minor units for each interval. */
  amount: number;
}

/** Expense planned for some days: one interval of a budget. */
export interface PlannedExpense {
  budget: NamedBudget;
  interval: Interval;
}

/** One interval of a pay period with the expenses planned in it. */
export interface PeriodPlan {
  period: PayPeriod;
  interval: Interval;
  /** Expenses with all their days in the interval. */
  expenses: PlannedExpense[];
  /**
   * Expenses with only some of their days in the interval. They are not counted, because there
   * is no way to know how much of them belongs to it.
   */
  partialExpenses: PlannedExpense[];
  planned: number;
  /** What is left after the planned expenses; negative if they are more than the money. */
  left: number;
}

/** Compares the money of an interval with the expenses planned in it, in the same currency. */
export function planPeriod(
  period: PayPeriod,
  interval: Interval,
  budgets: NamedBudget[],
): PeriodPlan {
  const touching = budgets
    .filter(({ currency }: Budget) => currency === period.currency)
    .flatMap((budget) =>
      intervalsWithin(budget, interval).map((days) => ({ budget, interval: days })),
    );
  const expenses = touching.filter((expense) => contains(interval, expense.interval));
  const planned = addAmounts(expenses.map(({ budget }) => budget.limit));
  return {
    period,
    interval,
    expenses,
    partialExpenses: touching.filter((expense) => !contains(interval, expense.interval)),
    planned,
    left: subtractAmounts(period.amount, planned),
  };
}
