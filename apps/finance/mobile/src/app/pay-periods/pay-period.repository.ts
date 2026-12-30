import { Injectable, inject } from '@angular/core';

import { BudgetRepository } from '../budgets/budget.repository';
import { Database } from '../database/database';
import { firstDay, lastDay } from '../shared/dates';
import { Interval, intervalsWithin } from '../shared/schedule';
import { PayPeriod, PeriodPlan, planPeriod } from './pay-period';

/** SQLite has no booleans: it stores 0 or 1. */
type PayPeriodRow = Omit<PayPeriod, 'repeatsMonthly'> & { repeatsMonthly: number };

/** Stores the pay periods and compares them with the budgets. */
@Injectable({ providedIn: 'root' })
export class PayPeriodRepository {
  private readonly database = inject(Database);
  private readonly budgets = inject(BudgetRepository);

  /** Plans of every interval with days in a month, in chronological order. */
  async listPlans(month: string): Promise<PeriodPlan[]> {
    const budgets = await this.budgets.list();
    const days = { start: firstDay(month), end: lastDay(month) };
    return (await this.list())
      .flatMap((period) =>
        intervalsWithin(period, days).map((interval) => planPeriod(period, interval, budgets)),
      )
      .sort((first, second) => first.interval.start.localeCompare(second.interval.start));
  }

  /** Plan of the interval of a pay period that starts on a day, if it exists. */
  async findPlan(id: string, start: string): Promise<PeriodPlan | undefined> {
    const period = await this.find(id);
    const interval =
      period &&
      intervalsWithin(period, { start, end: start }).find((candidate) => candidate.start === start);
    return interval && planPeriod(period, interval, await this.budgets.list());
  }

  /** Days of the first pay period that covers a day, if there is any. */
  async findIntervalAt(date: string): Promise<Interval | undefined> {
    return (await this.list()).flatMap((period) =>
      intervalsWithin(period, { start: date, end: date }),
    )[0];
  }

  /** The pay period with an id, if it exists. */
  async find(id: string): Promise<PayPeriod | undefined> {
    return (await this.list()).find((period) => period.id === id);
  }

  /** All the pay periods, by their first day. */
  async list(): Promise<PayPeriod[]> {
    const rows = await this.database.query<PayPeriodRow>(
      `SELECT id, currency, amount, start_date AS startDate, end_date AS endDate,
         repeats_monthly AS repeatsMonthly
       FROM pay_periods ORDER BY start_date`,
    );
    return rows.map((row) => ({ ...row, repeatsMonthly: row.repeatsMonthly === 1 }));
  }

  /** Creates the pay period, or updates it if it exists. */
  save(period: PayPeriod): Promise<void> {
    return this.database.run(
      `INSERT INTO pay_periods (id, currency, amount, start_date, end_date, repeats_monthly)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         currency = excluded.currency,
         amount = excluded.amount,
         start_date = excluded.start_date,
         end_date = excluded.end_date,
         repeats_monthly = excluded.repeats_monthly`,
      [
        period.id,
        period.currency,
        period.amount,
        period.startDate,
        period.endDate,
        Number(period.repeatsMonthly),
      ],
    );
  }

  /** Deletes a pay period. The budgets are kept. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM pay_periods WHERE id = ?', [id]);
  }
}
