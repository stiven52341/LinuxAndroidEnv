import { addMonths, lastDay, monthOf } from '../shared/dates';
import { InvalidInputError } from '../shared/form-error';
import { addAmounts } from '../shared/money';
import { AccountWithBalance } from './account';

const LAST_CLOSING_DAY = 31;

/** What the user can still spend with a card, negative if over its limit; `null` without limit. */
export function availableCredit({ creditLimit, balance }: AccountWithBalance): number | null {
  // What is owed is a negative balance.
  return creditLimit === null ? null : addAmounts([creditLimit, balance]);
}

/** First closing date of a card from a day on. Shorter months close on their last day. */
export function nextClosingDate(closingDay: number, from: string): string {
  const closing = closingDateIn(monthOf(from), closingDay);
  return closing >= from ? closing : closingDateIn(addMonths(monthOf(from), 1), closingDay);
}

/**
 * Reads the closing day typed by the user, which is optional.
 *
 * @throws InvalidInputError if it is not a day of a month
 */
export function parseClosingDay(text: string): number | null {
  if (!text.trim()) {
    return null;
  }
  const day = Number(text);
  if (!Number.isInteger(day) || day < 1 || day > LAST_CLOSING_DAY) {
    throw new InvalidInputError(`Enter a closing day from 1 to ${LAST_CLOSING_DAY}`);
  }
  return day;
}

function closingDateIn(month: string, closingDay: number): string {
  const date = `${month}-${String(closingDay).padStart(2, '0')}`;
  return date < lastDay(month) ? date : lastDay(month);
}
