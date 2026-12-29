/** What an account is. Stored in the database: never rename a value. */
export type AccountType =
  'cash' | 'checking' | 'savings' | 'investment' | 'credit_card' | 'debt' | 'other';

/** How a type of account is shown and understood. */
export interface AccountTypeInfo {
  type: AccountType;
  label: string;
  icon: string;
  /** Whether its balance is normally money the user owes, stored as a negative balance. */
  isDebt: boolean;
}

/** All the types, in the order they are offered. */
export const ACCOUNT_TYPES: readonly AccountTypeInfo[] = [
  { type: 'cash', label: 'Cash', icon: 'cash', isDebt: false },
  { type: 'checking', label: 'Checking', icon: 'business', isDebt: false },
  { type: 'savings', label: 'Savings', icon: 'lock-closed', isDebt: false },
  { type: 'investment', label: 'Investment', icon: 'trending-up', isDebt: false },
  { type: 'credit_card', label: 'Credit card', icon: 'card', isDebt: true },
  { type: 'debt', label: 'Loan or debt', icon: 'document-text', isDebt: true },
  { type: 'other', label: 'Other', icon: 'wallet', isDebt: false },
];

const INFO_BY_TYPE = new Map(ACCOUNT_TYPES.map((info) => [info.type, info]));

/** Information of a type. An unknown one, from a newer version of the app, counts as other. */
export function accountTypeInfo(type: AccountType): AccountTypeInfo {
  return INFO_BY_TYPE.get(type) ?? { type, label: 'Other', icon: 'wallet', isDebt: false };
}
