/** Kind of transaction a category classifies. */
export type CategoryType = 'expense' | 'income';

/** Reason for an expense or an income. */
export interface Category {
  id: string;
  name: string;
  type: CategoryType;
}
