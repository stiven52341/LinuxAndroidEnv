import { CARD_PAYMENT, RENT } from '../../testing/fixtures';
import { DuePayment, Payment, describeDue, remindersOf, toAgenda } from './payment';

function days(due: DuePayment[]): string[] {
  return due.map(({ payment, interval }) => `${payment.id} ${interval.start} ${interval.end}`);
}

function dates(payment: Payment, today: string, months = 1): string[] {
  return remindersOf(payment, today, months).map(({ date }) => date);
}

describe('toAgenda', () => {
  it('shows the next time of each payment, the closest first', () => {
    const { overdue, upcoming, paid } = toAgenda([RENT, CARD_PAYMENT], '2026-01-10');

    expect(days(upcoming)).toEqual(['card 2026-01-05 2026-01-20', 'rent 2026-01-30 2026-01-30']);
    expect(overdue).toEqual([]);
    expect(paid).toEqual([]);
  });

  it('keeps a payment that was missed next to the following one', () => {
    const { overdue, upcoming } = toAgenda([CARD_PAYMENT], '2026-01-21');

    expect(days(overdue)).toEqual(['card 2026-01-05 2026-01-20']);
    expect(days(upcoming)).toEqual(['card 2026-02-05 2026-02-20']);
  });

  it('moves to the following month when it is paid, even before its day', () => {
    const { overdue, upcoming, paid } = toAgenda(
      [{ ...RENT, paidMonths: ['2026-01', '2026-02'] }],
      '2026-01-10',
    );

    expect(overdue).toEqual([]);
    expect(days(upcoming)).toEqual(['rent 2026-03-30 2026-03-30']);
    expect(days(paid)).toEqual(['rent 2026-02-28 2026-02-28']);
  });

  it('identifies days in two months by the last one', () => {
    const payment = { ...CARD_PAYMENT, startDate: '2025-12-28', endDate: '2026-01-05' };

    const { upcoming } = toAgenda([{ ...payment, paidMonths: ['2026-01'] }], '2025-12-29');

    expect(days(upcoming)).toEqual(['card 2026-01-28 2026-02-05']);
  });

  it('shows once a payment that does not repeat', () => {
    const once = { ...RENT, repeatsMonthly: false };

    expect(days(toAgenda([once], '2026-03-01').overdue)).toEqual(['rent 2026-01-30 2026-01-30']);
    expect(toAgenda([once], '2026-03-01').upcoming).toEqual([]);
    expect(toAgenda([{ ...once, paidMonths: ['2026-01'] }], '2026-03-01')).toMatchObject({
      overdue: [],
      upcoming: [],
      paid: [{ month: '2026-01' }],
    });
  });

  it('never moves the day later when a month is longer', () => {
    const payment = { ...RENT, startDate: '2026-04-30', endDate: '2026-04-30' };

    expect(days(toAgenda([payment], '2026-05-01').upcoming)).toEqual([
      'rent 2026-05-30 2026-05-30',
    ]);
  });
});

describe('describeDue', () => {
  function describeOn(payment: Payment, today: string): string {
    const { overdue, upcoming } = toAgenda([payment], today);
    return describeDue([...overdue, ...upcoming][0], today).split(' · ')[1];
  }

  it('tells how close a day is', () => {
    expect(describeOn(RENT, '2026-01-28')).toBe('In 2 days');
    expect(describeOn(RENT, '2026-01-29')).toBe('Tomorrow');
    expect(describeOn(RENT, '2026-01-30')).toBe('Today');
    expect(describeOn(RENT, '2026-01-31')).toBe('1 day late');
  });

  it('tells how much is left of several days', () => {
    expect(describeOn(CARD_PAYMENT, '2026-01-04')).toBe('Starts in 1 day');
    expect(describeOn(CARD_PAYMENT, '2026-01-05')).toBe('15 days left');
    expect(describeOn(CARD_PAYMENT, '2026-01-20')).toBe('Last day');
  });
});

describe('remindersOf', () => {
  it('reminds before the day and on the day', () => {
    expect(remindersOf(RENT, '2026-01-01', 1)).toMatchObject([
      { date: '2026-01-27', title: 'Rent', body: expect.stringMatching(/^Due in 3 days, on /) },
      { date: '2026-01-30', title: 'Rent', body: 'Due today' },
    ]);
  });

  it('reminds when several days to pay start, before they end and on the last one', () => {
    expect(dates(CARD_PAYMENT, '2026-01-01')).toEqual(['2026-01-05', '2026-01-17', '2026-01-20']);
  });

  it('does not remind twice when the days are few', () => {
    const payment = { ...CARD_PAYMENT, endDate: '2026-01-07' };

    expect(dates(payment, '2026-01-01')).toEqual(['2026-01-05', '2026-01-07']);
  });

  it('only reminds on the day if the user prefers it', () => {
    expect(dates({ ...RENT, remindDaysBefore: 0 }, '2026-01-01')).toEqual(['2026-01-30']);
  });

  it('skips the days that passed and the months already paid', () => {
    expect(dates(RENT, '2026-01-28', 2)).toEqual(['2026-01-30', '2026-02-25', '2026-02-28']);
    expect(dates({ ...RENT, paidMonths: ['2026-01'] }, '2026-01-28', 2)).toEqual([
      '2026-02-25',
      '2026-02-28',
    ]);
  });

  it('reminds once of a payment that does not repeat', () => {
    expect(dates({ ...RENT, repeatsMonthly: false }, '2026-01-01', 12)).toHaveLength(2);
  });
});
