import { TestBed } from '@angular/core/testing';

import { CARD_PAYMENT, RENT, provideMemoryDatabase } from '../../testing/fixtures';
import { DuePayment, toAgenda } from './payment';
import { PaymentRepository } from './payment.repository';

const TODAY = '2026-01-10';

describe('PaymentRepository', () => {
  let payments: PaymentRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    payments = TestBed.inject(PaymentRepository);
    await payments.save(RENT);
    await payments.save(CARD_PAYMENT);
  });

  async function nextRent(): Promise<DuePayment> {
    const rent = await payments.find(RENT.id);
    return toAgenda(rent ? [rent] : [], TODAY).upcoming[0];
  }

  it('lists the payments by name', async () => {
    expect(await payments.list()).toEqual([CARD_PAYMENT, RENT]);
  });

  it('records a payment once and can forget it', async () => {
    const due = await nextRent();
    await payments.markPaid(due);
    await payments.markPaid(due);

    expect((await payments.find(RENT.id))?.paidMonths).toEqual(['2026-01']);
    expect((await payments.find(CARD_PAYMENT.id))?.paidMonths).toEqual([]);

    await payments.markUnpaid(due);
    expect((await payments.find(RENT.id))?.paidMonths).toEqual([]);
  });

  it('keeps the paid months when the days change', async () => {
    await payments.markPaid(await nextRent());
    await payments.save({ ...RENT, startDate: '2026-01-28', endDate: '2026-01-28' });

    expect(await payments.find(RENT.id)).toMatchObject({
      startDate: '2026-01-28',
      paidMonths: ['2026-01'],
    });
  });

  it('deletes a payment that was made', async () => {
    await payments.markPaid(await nextRent());
    await payments.delete(RENT.id);

    expect(await payments.list()).toEqual([CARD_PAYMENT]);
  });
});
