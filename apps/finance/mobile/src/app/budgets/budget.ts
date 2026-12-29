import { BudgetInterval, BudgetSchedule } from './budget-interval';

/** Limit of what to spend in a category and currency during some days. */
export interface Budget extends BudgetSchedule {
  id: string;
  categoryId: string;
  currency: string;
  /** Minor units for each interval. */
  limit: number;
}

/** One interval of a budget with what has been spent in it. */
export interface BudgetStatus extends Budget {
  categoryName: string;
  interval: BudgetInterval;
  spent: number;
}

/** Budgets that share the same days. */
export interface BudgetGroup {
  interval: BudgetInterval;
  budgets: BudgetStatus[];
}

/** Tells whether more than the limit has been spent. */
export function isExceeded(status: BudgetStatus): boolean {
  return status.spent > status.limit;
}

/** Groups the budgets by their days, in chronological order. */
export function groupByInterval(statuses: BudgetStatus[]): BudgetGroup[] {
  const groups = new Map<string, BudgetGroup>();
  for (const status of statuses) {
    const { start, end } = status.interval;
    const key = `${start}/${end}`;
    const group = groups.get(key) ?? { interval: status.interval, budgets: [] };
    group.budgets.push(status);
    groups.set(key, group);
  }
  return [...groups].sort(([first], [second]) => first.localeCompare(second)).map(([, g]) => g);
}
