import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { expense, provideMemoryDatabase, saveAccounts } from '../../testing/fixtures';
import { PayPeriodRepository } from '../pay-periods/pay-period.repository';
import { Interval } from '../shared/schedule';
import { TransactionRepository } from '../transactions/transaction.repository';
import { SummaryMode } from './summary-days';
import { SummaryPage } from './summary.page';
import { CurrencySummary } from './summary.repository';

/** Gives the tests access to what the template uses. */
interface Page {
  mode(): SummaryMode;
  days(): Interval;
  summaries(): CurrencySummary[];
  error(): string;
  ionViewWillEnter(): Promise<void>;
  changeMode(mode: SummaryMode): Promise<void>;
  move(step: 1 | -1): Promise<void>;
  show(days: Interval): Promise<void>;
}

describe('SummaryPage', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 2, 20) });
    localStorage.clear();
    await provideMemoryDatabase();
    TestBed.overrideTemplate(SummaryPage, '');
    await saveAccounts();
    const transactions = TestBed.inject(TransactionRepository);
    await transactions.save(expense({ date: '2026-03-15', amount: 100 }));
    await transactions.save(expense({ date: '2026-03-16', amount: 20 }));
  });

  afterEach(() => vi.useRealTimers());

  async function open(): Promise<Page> {
    const page = TestBed.createComponent(SummaryPage).componentInstance as unknown as Page;
    await page.ionViewWillEnter();
    return page;
  }

  it('starts with the current month', async () => {
    expect((await open()).summaries()).toMatchObject([{ expenses: 120 }]);
  });

  it('shows each half of the month', async () => {
    const page = await open();
    await page.changeMode('half');
    expect(page.summaries()).toMatchObject([{ expenses: 20 }]);

    await page.move(-1);
    expect(page.summaries()).toMatchObject([{ expenses: 100 }]);
  });

  it('remembers how the days are chosen', async () => {
    await (await open()).changeMode('half');

    expect((await open()).days()).toEqual({ start: '2026-03-16', end: '2026-03-31' });
  });

  it('starts the dates with the current pay period', async () => {
    await TestBed.inject(PayPeriodRepository).save({
      id: 'pay',
      currency: 'EUR',
      amount: 1_000,
      startDate: '2026-01-15',
      endDate: '2026-01-29',
      repeatsMonthly: true,
    });
    const page = await open();
    await page.changeMode('dates');

    expect(page.days()).toEqual({ start: '2026-03-15', end: '2026-03-29' });
    expect(page.summaries()).toMatchObject([{ expenses: 120 }]);
  });

  it('keeps the days shown if there is no pay period', async () => {
    const page = await open();
    await page.changeMode('dates');

    expect(page.days()).toEqual({ start: '2026-03-01', end: '2026-03-31' });
  });

  it('explains dates that are not possible instead of showing old totals', async () => {
    const page = await open();
    await page.show({ start: '2026-03-20', end: '2026-03-01' });

    expect(page.error()).toContain('last day');
    expect(page.summaries()).toEqual([]);
  });
});
