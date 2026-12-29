/** Limit of what to spend every month in a category and currency. */
export interface Budget {
  id: string;
  categoryId: string;
  currency: string;
  /** Minor units. */
  monthlyLimit: number;
}

/** Budget with what has been spent in a month. */
export interface BudgetStatus extends Budget {
  categoryName: string;
  spent: number;
}

/** Tells whether more than the limit has been spent. */
export function isExceeded(status: BudgetStatus): boolean {
  return status.spent > status.monthlyLimit;
}
