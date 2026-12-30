import { Account, isDebtAccount } from '../accounts/account';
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
  /** Empty if the expense does not pay a debt. */
  debtAccountId: string;
  debtAmountText: string;
  note: string;
}

/** Tells whether a transfer needs a second amount because its accounts use other currencies. */
export function needsDestinationAmount(draft: TransactionDraft, accounts: Account[]): boolean {
  return (
    draft.type === 'transfer' &&
    changesCurrency(accounts, draft.accountId, draft.destinationAccountId)
  );
}

/** Tells whether the payment of a debt needs a second amount because the debt is in another currency. */
export function needsDebtAmount(draft: TransactionDraft, accounts: Account[]): boolean {
  return (
    draft.type === 'expense' && changesCurrency(accounts, draft.accountId, draft.debtAccountId)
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
  const common = {
    type: draft.type,
    accountId: account.id,
    categoryId: null,
    budgetId: null,
    destinationAccountId: null,
    destinationAmount: null,
    debtAccountId: null,
    debtAmount: null,
    amount,
    note: draft.note.trim(),
  };
  if (draft.type === 'transfer') {
    return { ...common, ...toDestination(draft, accounts, account, amount) };
  }
  if (!draft.categoryId) {
    throw new InvalidInputError('Choose a category');
  }
  const details = { ...common, categoryId: draft.categoryId };
  return draft.type === 'income'
    ? details
    : {
        ...details,
        budgetId: draft.budgetId || null,
        ...toDebtPayment(draft, accounts, account, amount),
      };
}

function toDestination(
  draft: TransactionDraft,
  accounts: Account[],
  account: Account,
  amount: number,
): Pick<TransactionDetails, 'destinationAccountId' | 'destinationAmount'> {
  const destination = findAccount(
    accounts,
    draft.destinationAccountId,
    'Choose the destination account',
  );
  if (destination.id === account.id) {
    throw new InvalidInputError('Choose two different accounts');
  }
  if (isDebtAccount(account) || isDebtAccount(destination)) {
    throw new InvalidInputError(
      'Transfers are only between accounts with your money. Record the payment of a debt as an expense',
    );
  }
  return {
    destinationAccountId: destination.id,
    destinationAmount: needsDestinationAmount(draft, accounts)
      ? parsePositive(draft.destinationAmountText, destination.currency)
      : amount,
  };
}

function toDebtPayment(
  draft: TransactionDraft,
  accounts: Account[],
  account: Account,
  amount: number,
): Pick<TransactionDetails, 'debtAccountId' | 'debtAmount'> {
  if (!draft.debtAccountId) {
    return { debtAccountId: null, debtAmount: null };
  }
  const debt = findAccount(accounts, draft.debtAccountId, 'Choose the debt');
  if (isDebtAccount(account)) {
    throw new InvalidInputError('Pay the debt from an account with your money');
  }
  return {
    debtAccountId: debt.id,
    debtAmount: needsDebtAmount(draft, accounts)
      ? parsePositive(draft.debtAmountText, debt.currency)
      : amount,
  };
}

function changesCurrency(accounts: Account[], sourceId: string, targetId: string): boolean {
  const source = accounts.find(({ id }) => id === sourceId);
  const target = accounts.find(({ id }) => id === targetId);
  return source !== undefined && target !== undefined && source.currency !== target.currency;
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
