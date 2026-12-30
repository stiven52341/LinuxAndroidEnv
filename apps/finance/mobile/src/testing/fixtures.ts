import { TestBed } from '@angular/core/testing';

import { Account } from '../app/accounts/account';
import { AccountRepository } from '../app/accounts/account.repository';
import { Budget } from '../app/budgets/budget';
import { Database } from '../app/database/database';
import { Payment } from '../app/payments/payment';
import { Transaction } from '../app/transactions/transaction';
import { MemoryDatabase } from './memory-database';

export const FOOD_ID = '5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0001';
export const HOUSING_ID = '5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0002';
export const SALARY_ID = '5b0f4b0e-0c0a-4d53-9a35-3f1d5a1c0007';

export const WALLET: Account = {
  id: 'wallet',
  name: 'Wallet',
  type: 'cash',
  currency: 'EUR',
  openingBalance: 10_000,
  creditLimit: null,
  closingDay: null,
};
export const BANK: Account = {
  id: 'bank',
  name: 'Bank',
  type: 'checking',
  currency: 'EUR',
  openingBalance: 0,
  creditLimit: null,
  closingDay: null,
};
export const DOLLARS: Account = {
  id: 'usd',
  name: 'Dollars',
  type: 'savings',
  currency: 'USD',
  openingBalance: 0,
  creditLimit: null,
  closingDay: null,
};

/** Budget of 5.00 EUR for food in the first half of every month. */
export const FOOD_BUDGET: Budget = {
  id: 'food',
  label: '',
  categoryId: FOOD_ID,
  currency: 'EUR',
  limit: 500,
  startDate: '2026-01-01',
  endDate: '2026-01-15',
  repeatsMonthly: true,
};

/** Payment on the 30th of every month. */
export const RENT: Payment = {
  id: 'rent',
  name: 'Rent',
  startDate: '2026-01-30',
  endDate: '2026-01-30',
  repeatsMonthly: true,
  remindDaysBefore: 3,
  paidMonths: [],
};

/** Payment that can be made from the 5th to the 20th of every month. */
export const CARD_PAYMENT: Payment = {
  id: 'card',
  name: 'Credit card',
  startDate: '2026-01-05',
  endDate: '2026-01-20',
  repeatsMonthly: true,
  remindDaysBefore: 3,
  paidMonths: [],
};

/** Configures the injector with an empty in-memory database and returns it. */
export async function provideMemoryDatabase(): Promise<MemoryDatabase> {
  const database = await MemoryDatabase.create();
  TestBed.configureTestingModule({ providers: [{ provide: Database, useValue: database }] });
  return database;
}

/** Stores the accounts of the fixtures. */
export async function saveAccounts(): Promise<void> {
  const accounts = TestBed.inject(AccountRepository);
  for (const account of [WALLET, BANK, DOLLARS]) {
    await accounts.save(account);
  }
}

/** Food expense of 1.00 EUR, with the given changes. */
export function expense(changes: Partial<Transaction> = {}): Transaction {
  return {
    id: crypto.randomUUID(),
    type: 'expense',
    accountId: WALLET.id,
    categoryId: FOOD_ID,
    budgetId: null,
    debtAccountId: null,
    debtAmount: null,
    destinationAccountId: null,
    amount: 100,
    destinationAmount: null,
    date: '2026-03-15',
    note: '',
    ...changes,
  };
}

/** Transfer of 1.00 EUR from the wallet to the bank, with the given changes. */
export function transfer(changes: Partial<Transaction> = {}): Transaction {
  return expense({
    type: 'transfer',
    categoryId: null,
    destinationAccountId: BANK.id,
    destinationAmount: 100,
    ...changes,
  });
}

/** Loan of 300.00 EUR. */
export const LOAN: Account = {
  id: 'loan',
  name: 'Loan',
  type: 'debt',
  currency: 'EUR',
  openingBalance: -30_000,
  creditLimit: null,
  closingDay: null,
};

export const CARD: Account = {
  id: 'card',
  name: 'Card',
  type: 'credit_card',
  currency: 'EUR',
  openingBalance: -30_000,
  creditLimit: null,
  closingDay: null,
};
