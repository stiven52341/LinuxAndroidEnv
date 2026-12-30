import { WALLET, expense } from '../../testing/fixtures';
import { TransactionListItem, groupByDay } from './transaction';

function item(id: string, date: string): TransactionListItem {
  return {
    ...expense({ id, date }),
    accountName: WALLET.name,
    currency: WALLET.currency,
    categoryName: 'Food',
    destinationAccountName: null,
    debtAccountName: null,
  };
}

describe('groupByDay', () => {
  it('keeps the order of the days and of their transactions', () => {
    const days = groupByDay([
      item('c', '2026-03-02'),
      item('b', '2026-03-01'),
      item('a', '2026-03-01'),
    ]);

    expect(days.map(({ date, items }) => [date, items.map(({ id }) => id)])).toEqual([
      ['2026-03-02', ['c']],
      ['2026-03-01', ['b', 'a']],
    ]);
  });
});
