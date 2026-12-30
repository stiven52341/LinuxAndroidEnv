/** Kind of money movement. A transfer moves money between two of the user's accounts. */
export type TransactionType = 'expense' | 'income' | 'transfer';

/** What a transaction does, without saying when. Shared with recurring transactions. */
export interface TransactionDetails {
  type: TransactionType;
  accountId: string;
  /** `null` only in transfers. */
  categoryId: string | null;
  /** Budget the user chose for an expense; `null` if it does not count in any. */
  budgetId: string | null;
  /** Account that receives a transfer; `null` otherwise. */
  destinationAccountId: string | null;
  /** Positive minor units in the currency of the account. */
  amount: number;
  /** Minor units received by a transfer, in the currency of its destination. */
  destinationAmount: number | null;
  note: string;
}

/** Movement of money on a day. */
export interface Transaction extends TransactionDetails {
  id: string;
  date: string;
}

/** Transaction with the names needed to show it. */
export interface TransactionListItem extends Transaction {
  accountName: string;
  currency: string;
  categoryName: string | null;
  destinationAccountName: string | null;
}

/** Transactions of one day. */
export interface TransactionDay {
  date: string;
  items: TransactionListItem[];
}

/** Groups transactions ordered by date into days, keeping their order. */
export function groupByDay(items: TransactionListItem[]): TransactionDay[] {
  const days: TransactionDay[] = [];
  for (const item of items) {
    const last = days.at(-1);
    if (last?.date === item.date) {
      last.items.push(item);
    } else {
      days.push({ date: item.date, items: [item] });
    }
  }
  return days;
}
