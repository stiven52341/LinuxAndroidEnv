import { TestBed } from '@angular/core/testing';

import {
  BANK,
  CARD,
  DOLLARS,
  SALARY_ID,
  WALLET,
  expense,
  provideMemoryDatabase,
  saveAccounts,
  transfer,
} from '../../testing/fixtures';
import { TransactionRepository } from '../transactions/transaction.repository';
import { AccountRepository } from './account.repository';

describe('AccountRepository', () => {
  let accounts: AccountRepository;
  let transactions: TransactionRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    accounts = TestBed.inject(AccountRepository);
    transactions = TestBed.inject(TransactionRepository);
    await saveAccounts();
  });

  async function balanceOf(id: string): Promise<number | undefined> {
    return (await accounts.list()).find((account) => account.id === id)?.balance;
  }

  it('calculates balances from every kind of transaction', async () => {
    await transactions.save(expense({ amount: 2_500 }));
    await transactions.save(expense({ type: 'income', categoryId: SALARY_ID, amount: 1_000 }));
    await transactions.save(transfer({ amount: 3_000, destinationAmount: 3_000 }));

    expect(await balanceOf(WALLET.id)).toBe(5_500);
    expect(await balanceOf(BANK.id)).toBe(3_000);
  });

  it('adds the received amount when a transfer changes currency', async () => {
    await transactions.save(
      transfer({ destinationAccountId: DOLLARS.id, amount: 1_000, destinationAmount: 1_170 }),
    );

    expect(await balanceOf(WALLET.id)).toBe(9_000);
    expect(await balanceOf(DOLLARS.id)).toBe(1_170);
  });

  it('updates an account without losing its transactions', async () => {
    await transactions.save(expense({ amount: 1_000 }));
    await accounts.save({ ...WALLET, name: 'Cash' });

    expect((await accounts.list()).map(({ name }) => name)).toEqual(['Bank', 'Cash', 'Dollars']);
    expect(await balanceOf(WALLET.id)).toBe(9_000);
  });

  it('protects accounts that have transactions', async () => {
    await transactions.save(transfer());

    expect(await accounts.isInUse(BANK.id)).toBe(true);
    await expect(accounts.delete(BANK.id)).rejects.toThrow();
  });

  it('deletes accounts that are not in use', async () => {
    expect(await accounts.isInUse(DOLLARS.id)).toBe(false);
    await accounts.delete(DOLLARS.id);

    expect(await balanceOf(DOLLARS.id)).toBeUndefined();
  });

  it('reduces a debt when it is paid with an expense', async () => {
    await accounts.save(CARD);
    await transactions.save(expense({ accountId: CARD.id, amount: 5_000 }));
    await transactions.save(
      expense({ debtAccountId: CARD.id, amount: 20_000, debtAmount: 20_000 }),
    );

    expect(await balanceOf(CARD.id)).toBe(-15_000);
    expect(await balanceOf(WALLET.id)).toBe(-10_000);
  });

  it('protects a debt that has payments', async () => {
    await accounts.save(CARD);
    await transactions.save(expense({ debtAccountId: CARD.id, debtAmount: 100 }));

    expect(await accounts.isInUse(CARD.id)).toBe(true);
  });
});
