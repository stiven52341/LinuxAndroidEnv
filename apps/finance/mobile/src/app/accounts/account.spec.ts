import { BANK, CARD, DOLLARS, WALLET } from '../../testing/fixtures';
import { groupAccounts, totalsByCurrency } from './account';

describe('totalsByCurrency', () => {
  it('adds up each currency separately', () => {
    const accounts = [
      { ...DOLLARS, balance: 700 },
      { ...WALLET, balance: 1_000 },
      { ...BANK, balance: -250 },
    ];

    expect(totalsByCurrency(accounts)).toEqual([
      { currency: 'EUR', amount: 750 },
      { currency: 'USD', amount: 700 },
    ]);
  });
});

describe('groupAccounts', () => {
  it('separates what the user has from what the user owes', () => {
    const groups = groupAccounts([
      { ...CARD, balance: -30_000 },
      { ...WALLET, balance: 1_000 },
    ]);

    expect(groups.map(({ isDebt, accounts }) => [isDebt, accounts.map(({ id }) => id)])).toEqual([
      [false, [WALLET.id]],
      [true, [CARD.id]],
    ]);
  });

  it('leaves out empty groups', () => {
    expect(groupAccounts([{ ...WALLET, balance: 0 }])).toHaveLength(1);
  });
});
