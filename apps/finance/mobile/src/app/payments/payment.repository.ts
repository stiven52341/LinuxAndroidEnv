import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { DuePayment, Payment } from './payment';

/** SQLite has no booleans: it stores 0 or 1. */
type PaymentRow = Omit<Payment, 'repeatsMonthly' | 'paidMonths'> & { repeatsMonthly: number };

/** Stores the payments and which ones were made. */
@Injectable({ providedIn: 'root' })
export class PaymentRepository {
  private readonly database = inject(Database);

  /** All the payments by name. */
  async list(): Promise<Payment[]> {
    const rows = await this.database.query<PaymentRow>(
      `SELECT id, name, start_date AS startDate, end_date AS endDate,
         repeats_monthly AS repeatsMonthly, remind_days_before AS remindDaysBefore
       FROM payments ORDER BY name COLLATE NOCASE`,
    );
    const paid = await this.database.query<{ paymentId: string; month: string }>(
      'SELECT payment_id AS paymentId, due_month AS month FROM paid_payments',
    );
    return rows.map((row) => ({
      ...row,
      repeatsMonthly: row.repeatsMonthly === 1,
      paidMonths: paid.filter(({ paymentId }) => paymentId === row.id).map(({ month }) => month),
    }));
  }

  /** The payment with an id, if it exists. */
  async find(id: string): Promise<Payment | undefined> {
    return (await this.list()).find((payment) => payment.id === id);
  }

  /** Creates the payment, or updates it if it exists. The paid months are not changed. */
  save(payment: Omit<Payment, 'paidMonths'>): Promise<void> {
    return this.database.run(
      `INSERT INTO payments (id, name, start_date, end_date, repeats_monthly, remind_days_before)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         name = excluded.name,
         start_date = excluded.start_date,
         end_date = excluded.end_date,
         repeats_monthly = excluded.repeats_monthly,
         remind_days_before = excluded.remind_days_before`,
      [
        payment.id,
        payment.name,
        payment.startDate,
        payment.endDate,
        Number(payment.repeatsMonthly),
        payment.remindDaysBefore,
      ],
    );
  }

  /** Records that a payment was made. */
  markPaid({ payment, month }: DuePayment): Promise<void> {
    return this.database.run(
      'INSERT OR IGNORE INTO paid_payments (payment_id, due_month) VALUES (?, ?)',
      [payment.id, month],
    );
  }

  /** Forgets that a payment was made. */
  markUnpaid({ payment, month }: DuePayment): Promise<void> {
    return this.database.run('DELETE FROM paid_payments WHERE payment_id = ? AND due_month = ?', [
      payment.id,
      month,
    ]);
  }

  /** Deletes a payment and the record of when it was made. */
  delete(id: string): Promise<void> {
    return this.database.runAll([
      { statement: 'DELETE FROM paid_payments WHERE payment_id = ?', values: [id] },
      { statement: 'DELETE FROM payments WHERE id = ?', values: [id] },
    ]);
  }
}
