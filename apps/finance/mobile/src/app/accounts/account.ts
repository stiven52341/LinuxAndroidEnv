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
