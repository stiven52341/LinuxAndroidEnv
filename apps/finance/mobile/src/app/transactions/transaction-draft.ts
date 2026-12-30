import { Account } from '../accounts/account';
import { InvalidInputError } from '../shared/form-error';
import { parseAmount } from '../shared/money';
import { TransactionDetails, TransactionType } from './transaction';

/** Values of the transaction form, as typed by the user. */
export interface TransactionDraft {
  type: TransactionType;
  accountId: string;
  categoryId: string;
  /** Empty if the user did not choose a budget. */
  budgetId: string;
  destinationAccountId: string;
  amountText: string;
  destinationAmountText: string;
  note: string;
}

/** Tells whether a transfer needs a second amount because its accounts use other currencies. */
export function needsDestinationAmount(draft: TransactionDraft, accounts: Account[]): boolean {
  const source = accounts.find(({ id }) => id === draft.accountId);
  const destination = accounts.find(({ id }) => id === draft.destinationAccountId);
  return (
    draft.type === 'transfer' &&
    source !== undefined &&
    destination !== undefined &&
    source.currency !== destination.currency
  );
}

/**
 * Validates the form and converts it into the details of a transaction.
 *
 * @throws InvalidInputError if a value is missing or wrong
 */
export function toDetails(draft: TransactionDraft, accounts: Account[]): TransactionDetails {
  const account = findAccount(accounts, draft.accountId, 'Choose an account');
  const amount = parsePositive(draft.amountText, account.currency);
  const common = { type: draft.type, accountId: account.id, amount, note: draft.note.trim() };
  if (draft.type !== 'transfer') {
    if (!draft.categoryId) {
      throw new InvalidInputError('Choose a category');
    }
    return {
      ...common,
      categoryId: draft.categoryId,
      budgetId: draft.type === 'expense' ? draft.budgetId || null : null,
      destinationAccountId: null,
      destinationAmount: null,
    };
  }
  const destination = findAccount(
    accounts,
    draft.destinationAccountId,
    'Choose the destination account',
  );
  if (destination.id === account.id) {
    throw new InvalidInputError('Choose two different accounts');
  }
  return {
    ...common,
    categoryId: null,
    budgetId: null,
    destinationAccountId: destination.id,
    destinationAmount: needsDestinationAmount(draft, accounts)
      ? parsePositive(draft.destinationAmountText, destination.currency)
      : amount,
  };
}

function findAccount(accounts: Account[], id: string, message: string): Account {
  const account = accounts.find((candidate) => candidate.id === id);
  if (!account) {
    throw new InvalidInputError(message);
  }
  return account;
}

function parsePositive(text: string, currency: string): number {
  const amount = parseAmount(text, currency);
  if (amount === null || amount <= 0) {
    throw new InvalidInputError(
      `Enter a valid amount in ${currency}, without thousands separators`,
    );
  }
  return amount;
}
