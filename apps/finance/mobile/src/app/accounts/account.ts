/** Place where money is kept, such as a bank account or a wallet. */
export interface Account {
  id: string;
  name: string;
  /** ISO 4217 code. */
  currency: string;
  /** Minor units the account had before its first transaction. */
  openingBalance: number;
}

/** Account with its current balance in minor units. */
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
    totals.set(currency, (totals.get(currency) ?? 0) + balance);
  }
  return [...totals]
    .map(([currency, amount]) => ({ currency, amount }))
    .sort((first, second) => first.currency.localeCompare(second.currency));
}
