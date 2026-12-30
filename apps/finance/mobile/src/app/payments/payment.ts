import {
  addDays,
  addMonths,
  daysBetween,
  formatDateRange,
  monthOf,
  monthsBetween,
  occurrenceDate,
} from '../shared/dates';
import { Interval, Schedule } from '../shared/schedule';

/** Something to pay on a day, or on any of several days, once or every month. */
export interface Payment extends Schedule {
  id: string;
  name: string;
  /** Days before the last day to pay when the user is reminded. */
  remindDaysBefore: number;
  /** Months, as `YYYY-MM`, already paid. Each one is the month of the last day to pay. */
  paidMonths: string[];
}

/** One of the times that a payment has to be made. */
export interface DuePayment {
  payment: Payment;
  interval: Interval;
  /** Month of the last day to pay, which identifies it even if the days change later. */
  month: string;
}

/** Payments by what the user has to do with them. */
export interface PaymentAgenda {
  /** Their last day passed and they are not paid. */
  overdue: DuePayment[];
  /** Next time of each payment. */
  upcoming: DuePayment[];
  /** Last time each payment was paid. */
  paid: DuePayment[];
}

/** Text to show the user on a day. */
export interface Reminder {
  /** Always the same for the same reminder. */
  key: string;
  date: string;
  title: string;
  body: string;
}

/** Sorts the payments by what is pending on a day. Only the last missed time is overdue. */
export function toAgenda(payments: Payment[], today: string): PaymentAgenda {
  return {
    overdue: collect(payments, (payment) => lastOverdue(payment, today)),
    upcoming: collect(payments, (payment) => nextUnpaid(payment, today)),
    paid: collect(payments, lastPaid),
  };
}

/** Days of a payment and how close they are, such as "Jan 5 – 20 · 3 days left". */
export function describeDue({ interval }: DuePayment, today: string): string {
  return `${formatDateRange(interval.start, interval.end)} · ${proximity(interval, today)}`;
}

/**
 * Reminders of a payment from a day on, without the times already paid. The user is reminded some
 * days before the last day and on that day and, if there are several days to pay, on the first.
 */
export function remindersOf(payment: Payment, today: string, months: number): Reminder[] {
  const first = firstIndexFrom(payment, today);
  return Array.from({ length: months }, (_, offset) => dueAt(payment, first + offset))
    .filter((due) => due !== undefined)
    .filter((due) => !isPaid(due))
    .flatMap(remindersOfDue)
    .filter(({ date }) => date >= today);
}

function remindersOfDue({ payment, interval: { start, end }, month }: DuePayment): Reminder[] {
  const reminder = (kind: string, date: string, body: string): Reminder => ({
    key: `${payment.id}/${month}/${kind}`,
    date,
    title: payment.name,
    body,
  });
  const lastDay = formatDateRange(end, end);
  const before = addDays(end, -payment.remindDaysBefore);
  const daysLeft = countDays(payment.remindDaysBefore);
  if (start === end) {
    const reminders = [reminder('last', end, 'Due today')];
    return before < end
      ? [reminder('before', before, `Due in ${daysLeft}, on ${lastDay}`), ...reminders]
      : reminders;
  }
  const reminders = [reminder('first', start, `You can pay from today until ${lastDay}`)];
  if (start < before && before < end) {
    reminders.push(reminder('before', before, `${daysLeft} left to pay, until ${lastDay}`));
  }
  return [...reminders, reminder('last', end, 'Today is the last day to pay')];
}

function proximity({ start, end }: Interval, today: string): string {
  if (end < today) {
    return `${countDays(daysBetween(end, today))} late`;
  }
  if (start === end) {
    return daysUntil(start, today);
  }
  if (today < start) {
    return `Starts in ${countDays(daysBetween(today, start))}`;
  }
  return today === end ? 'Last day' : `${countDays(daysBetween(today, end))} left`;
}

function daysUntil(date: string, today: string): string {
  const days = daysBetween(today, date);
  if (days <= 1) {
    return days === 1 ? 'Tomorrow' : 'Today';
  }
  return `In ${countDays(days)}`;
}

function countDays(count: number): string {
  return count === 1 ? '1 day' : `${count} days`;
}

function collect(
  payments: Payment[],
  find: (payment: Payment) => DuePayment | undefined,
): DuePayment[] {
  return payments
    .map(find)
    .filter((due) => due !== undefined)
    .sort((first, second) => first.interval.end.localeCompare(second.interval.end));
}

function nextUnpaid(payment: Payment, today: string): DuePayment | undefined {
  let index = firstIndexFrom(payment, today);
  let due = dueAt(payment, index);
  while (due && isPaid(due)) {
    index++;
    due = dueAt(payment, index);
  }
  return due;
}

function lastOverdue(payment: Payment, today: string): DuePayment | undefined {
  const due = dueAt(payment, firstIndexFrom(payment, today) - 1);
  return due && !isPaid(due) ? due : undefined;
}

function lastPaid(payment: Payment): DuePayment | undefined {
  const month = [...payment.paidMonths].sort().at(-1);
  return month ? dueAt(payment, monthsBetween(monthOf(payment.endDate), month)) : undefined;
}

function isPaid({ payment, month }: DuePayment): boolean {
  return payment.paidMonths.includes(month);
}

/** Index of the first time whose last day is not before a day. */
function firstIndexFrom({ endDate, repeatsMonthly }: Payment, date: string): number {
  const months = repeatsMonthly ? monthsBetween(monthOf(endDate), monthOf(date)) : 0;
  const index = Math.max(0, months);
  return occurrenceDate(endDate, 'monthly', index) < date ? index + 1 : index;
}

/**
 * Days of one repetition, if it exists. Unlike in a budget, the last day of a short month does not
 * move to the end of longer ones: a reminder one day early is safe, and one day late is not.
 */
function dueAt(payment: Payment, index: number): DuePayment | undefined {
  if (index < 0 || (index > 0 && !payment.repeatsMonthly)) {
    return undefined;
  }
  return {
    payment,
    interval: {
      start: occurrenceDate(payment.startDate, 'monthly', index),
      end: occurrenceDate(payment.endDate, 'monthly', index),
    },
    month: addMonths(monthOf(payment.endDate), index),
  };
}
