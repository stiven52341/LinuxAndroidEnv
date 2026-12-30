import { Frequency, occurrenceDate } from '../shared/dates';
import { TransactionDetails } from '../transactions/transaction';

/** Rule that creates the same transaction periodically. */
export interface RecurringTransaction extends TransactionDetails {
  id: string;
  frequency: Frequency;
  /** Day of the first occurrence, which fixes the day of the others. */
  startDate: string;
  /** Number of occurrences already added to the transactions. */
  createdOccurrences: number;
}

/** Day of the first occurrence that was not added to the transactions yet. */
export function nextDate(rule: RecurringTransaction): string {
  return occurrenceDate(rule.startDate, rule.frequency, rule.createdOccurrences);
}

/** Recurring transaction with the names needed to show it. */
export interface RecurringListItem extends RecurringTransaction {
  accountName: string;
  currency: string;
  categoryName: string | null;
  destinationAccountName: string | null;
  debtAccountName: string | null;
}
