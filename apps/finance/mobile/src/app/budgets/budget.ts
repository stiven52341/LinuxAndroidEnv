import { Interval, Schedule } from '../shared/schedule';

/** Limit of what to spend in a category and currency during some days. */
export interface Budget extends Schedule {
  id: string;
  /** Optional text to tell apart budgets of the same category; empty if there is none. */
  label: string;
  categoryId: string;
  currency: string;
  /** Minor units for each interval. */
  limit: number;
}

/** Budget with the name of its category. */
export interface NamedBudget extends Budget {
  categoryName: string;
}

/** Main text of a budget: its label or, without one, its category. */
export function budgetTitle({ label, categoryName }: NamedBudget): string {
  return label || categoryName;
}

/** One interval of a budget with what has been spent in it. */
export interface BudgetStatus extends NamedBudget {
  interval: Interval;
  spent: number;
}

/** Budgets that share the same days. */
export interface BudgetGroup {
  interval: Interval;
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
