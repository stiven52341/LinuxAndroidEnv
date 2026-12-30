import { TestBed } from '@angular/core/testing';

import {
  CARD_PAYMENT,
  RENT,
  expense,
  provideMemoryDatabase,
  saveAccounts,
} from '../../testing/fixtures';
import { TransactionRepository } from '../transactions/transaction.repository';
import { PaymentRepository } from './payment.repository';

const JANUARY = '2026-01';
const FEBRUARY = '2026-02';

describe('PaymentRepository', () => {
  let payments: PaymentRepository;
  let transactions: TransactionRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    payments = TestBed.inject(PaymentRepository);
    transactions = TestBed.inject(TransactionRepository);
    await saveAccounts();
    await payments.save(RENT);
    await payments.save(CARD_PAYMENT);
  });

  it('lists the payments by name', async () => {
    expect(await payments.list()).toEqual([CARD_PAYMENT, RENT]);
  });

  it('records a payment and can forget it', async () => {
    await payments.markPaid(RENT.id, JANUARY);

    expect((await payments.find(RENT.id))?.paidMonths).toEqual([JANUARY]);
    expect((await payments.find(CARD_PAYMENT.id))?.paidMonths).toEqual([]);
    expect(await payments.hasTransaction(RENT.id, JANUARY)).toBe(false);

    await payments.markUnpaid(RENT.id, JANUARY);
    expect((await payments.find(RENT.id))?.paidMonths).toEqual([]);
  });

  it('records the transaction of a payment and deletes only that one when undoing', async () => {
    const [january, february] = [expense(), expense()];
    await payments.markPaid(RENT.id, FEBRUARY, february);
    await payments.markPaid(RENT.id, JANUARY, january);

    expect(await transactions.find(february.id)).toEqual(february);
    expect(await payments.findLastTransaction(RENT.id)).toEqual(february);
    expect(await payments.findLastTransaction(CARD_PAYMENT.id)).toBeUndefined();

    await payments.markUnpaid(RENT.id, FEBRUARY);
    expect(await transactions.find(february.id)).toBeUndefined();
    expect(await payments.findLastTransaction(RENT.id)).toEqual(january);
  });

  it('records nothing when the payment was already made', async () => {
    await payments.markPaid(RENT.id, JANUARY);
    const repeated = expense();

    await expect(payments.markPaid(RENT.id, JANUARY, repeated)).rejects.toThrow();

    expect(await transactions.find(repeated.id)).toBeUndefined();
  });

  it('stays paid when its transaction is deleted', async () => {
    const transaction = expense();
    await payments.markPaid(RENT.id, JANUARY, transaction);
    await transactions.delete(transaction.id);

    expect((await payments.find(RENT.id))?.paidMonths).toEqual([JANUARY]);
    expect(await payments.hasTransaction(RENT.id, JANUARY)).toBe(false);
  });

  it('keeps the paid months when the days change', async () => {
    await payments.markPaid(RENT.id, JANUARY);
    await payments.save({ ...RENT, startDate: '2026-01-28', endDate: '2026-01-28' });

    expect(await payments.find(RENT.id)).toMatchObject({
      startDate: '2026-01-28',
      paidMonths: ['2026-01'],
    });
  });

  it('keeps the transactions of a deleted payment', async () => {
    const transaction = expense();
    await payments.markPaid(RENT.id, JANUARY, transaction);
    await payments.delete(RENT.id);

    expect(await payments.list()).toEqual([CARD_PAYMENT]);
    expect(await transactions.find(transaction.id)).toEqual(transaction);
  });
});
