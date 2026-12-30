import { BANK, DOLLARS, FOOD_ID, WALLET } from '../../testing/fixtures';
import { TransactionDraft, needsDestinationAmount, toDetails } from './transaction-draft';

const ACCOUNTS = [WALLET, BANK, DOLLARS];

function draft(changes: Partial<TransactionDraft> = {}): TransactionDraft {
  return {
    type: 'expense',
    accountId: WALLET.id,
    categoryId: FOOD_ID,
    budgetId: '',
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
