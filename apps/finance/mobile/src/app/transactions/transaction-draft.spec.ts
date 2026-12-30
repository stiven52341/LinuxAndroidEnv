import { BANK, CARD, DOLLARS, FOOD_ID, WALLET } from '../../testing/fixtures';
import {
  TransactionDraft,
  needsDebtAmount,
  needsDestinationAmount,
  toDetails,
} from './transaction-draft';

const ACCOUNTS = [WALLET, BANK, DOLLARS, CARD];

function draft(changes: Partial<TransactionDraft> = {}): TransactionDraft {
  return {
    type: 'expense',
    accountId: WALLET.id,
    categoryId: FOOD_ID,
    budgetId: '',
    debtAccountId: '',
    debtAmountText: '',
    destinationAccountId: '',
    amountText: '12.50',
    destinationAmountText: '',
    note: ' Lunch ',
    ...changes,
  };
}

describe('toDetails', () => {
  it('converts an expense', () => {
    expect(toDetails(draft(), ACCOUNTS)).toEqual({
      type: 'expense',
      accountId: WALLET.id,
      categoryId: FOOD_ID,
      budgetId: null,
      debtAccountId: null,
      debtAmount: null,
      destinationAccountId: null,
      amount: 1250,
      destinationAmount: null,
      note: 'Lunch',
    });
  });

  it('keeps the budget only in expenses', () => {
    const budgeted = draft({ budgetId: 'food' });

    expect(toDetails(budgeted, ACCOUNTS).budgetId).toBe('food');
    expect(toDetails({ ...budgeted, type: 'income' }, ACCOUNTS).budgetId).toBeNull();
  });

  it('pays a debt with an expense', () => {
    const payment = draft({ debtAccountId: CARD.id });

    expect(toDetails(payment, ACCOUNTS)).toMatchObject({
      type: 'expense',
      destinationAccountId: null,
      debtAccountId: CARD.id,
      debtAmount: 1250,
    });
    expect(toDetails({ ...payment, type: 'income' }, ACCOUNTS).debtAccountId).toBeNull();
  });

  it('uses the typed amount for a debt in another currency', () => {
    const payment = draft({
      accountId: DOLLARS.id,
      debtAccountId: CARD.id,
      debtAmountText: '11',
    });

    expect(needsDebtAmount(payment, ACCOUNTS)).toBe(true);
    expect(toDetails(payment, ACCOUNTS)).toMatchObject({ amount: 1250, debtAmount: 1100 });
  });

  it('receives the same amount in a transfer without currency change', () => {
    const details = toDetails(
      draft({ type: 'transfer', destinationAccountId: BANK.id, destinationAmountText: '99' }),
      ACCOUNTS,
    );

    expect(details).toMatchObject({ categoryId: null, amount: 1250, destinationAmount: 1250 });
  });

  it('uses the typed amount in a transfer with currency change', () => {
    const exchange = draft({
      type: 'transfer',
      destinationAccountId: DOLLARS.id,
      destinationAmountText: '14.60',
    });

    expect(needsDestinationAmount(exchange, ACCOUNTS)).toBe(true);
    expect(toDetails(exchange, ACCOUNTS).destinationAmount).toBe(1460);
  });

  it.each([
    ['no account', { accountId: '' }, 'Choose an account'],
    ['no category', { categoryId: '' }, 'Choose a category'],
    ['zero', { amountText: '0' }, 'valid amount'],
    ['a negative amount', { amountText: '-3' }, 'valid amount'],
    [
      'a transfer to a debt',
      { type: 'transfer' as const, destinationAccountId: 'card' },
      'payment of a debt as an expense',
    ],
    [
      'a transfer from a debt',
      { type: 'transfer' as const, accountId: 'card', destinationAccountId: 'bank' },
      'only between accounts with your money',
    ],
    ['a debt paid with a debt', { accountId: 'card', debtAccountId: 'card' }, 'with your money'],
    ['no destination', { type: 'transfer' as const }, 'destination'],
    [
      'the same account',
      { type: 'transfer' as const, destinationAccountId: 'wallet' },
      'different',
    ],
    ['no received amount', { type: 'transfer' as const, destinationAccountId: 'usd' }, 'USD'],
  ])('rejects %s', (_, changes, message) => {
    expect(() => toDetails(draft(changes), ACCOUNTS)).toThrow(message);
  });
});
