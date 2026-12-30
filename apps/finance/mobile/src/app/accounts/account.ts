import { addAmounts } from '../shared/money';
import { AccountType, accountTypeInfo } from './account-type';

/** Place where money is kept or owed, such as a wallet, a bank account or a credit card. */
export interface Account {
  id: string;
  name: string;
  type: AccountType;
  /** ISO 4217 code. */
  currency: string;
  /** Minor units before the first transaction; negative if they are owed. */
  openingBalance: number;
  /** Most that can be owed in a credit card, in minor units, if the user entered it. */
  creditLimit: number | null;
  /** Day of the month when a credit card closes its statement, if the user entered it. */
  closingDay: number | null;
}

/** Account with its current balance in minor units; negative if it is owed. */
export interface AccountWithBalance extends Account {
  balance: number;
}

/** Money in all the accounts of a currency, in minor units. */
export interface CurrencyTotal {
  currency: string;
  amount: number;
}

/** Adds up the balances of each currency, ordered by currency. */
export function totalsByCurrency(accounts: AccountWithBalance[]): CurrencyTotal[] {
  const totals = new Map<string, number>();
  for (const { currency, balance } of accounts) {
    totals.set(currency, addAmounts([totals.get(currency) ?? 0, balance]));
  }
  return [...totals]
    .map(([currency, amount]) => ({ currency, amount }))
    .sort((first, second) => first.currency.localeCompare(second.currency));
}

/** Tells whether an account is money the user owes, such as a credit card or a loan. */
export function isDebtAccount({ type }: Account): boolean {
  return accountTypeInfo(type).isDebt;
}

/** Accounts shown together. */
export interface AccountGroup {
  title: string;
  /** Whether the amounts are what the user owes. */
  isDebt: boolean;
  accounts: AccountWithBalance[];
}

/** Separates what the user has from what the user owes, without empty groups. */
export function groupAccounts(accounts: AccountWithBalance[]): AccountGroup[] {
  return [
    { title: 'What you have', isDebt: false, accounts: accounts.filter((a) => !isDebtAccount(a)) },
    { title: 'What you owe', isDebt: true, accounts: accounts.filter(isDebtAccount) },
  ].filter((group) => group.accounts.length > 0);
}
