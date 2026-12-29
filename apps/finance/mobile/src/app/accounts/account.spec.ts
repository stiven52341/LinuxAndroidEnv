import { BANK, DOLLARS, WALLET } from '../../testing/fixtures';
import { totalsByCurrency } from './account';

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
