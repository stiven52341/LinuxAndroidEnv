import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular/lazy';
import { vi } from 'vitest';

import { CARD, WALLET, provideMemoryDatabase } from '../../testing/fixtures';
import { AccountFormPage } from './account-form.page';
import { AccountType } from './account-type';
import { AccountRepository } from './account.repository';

/** Gives the tests access to what the template uses. */
interface Form {
  name: { set(value: string): void };
  currency: { set(value: string): void };
  openingBalanceText: { (): string; set(value: string): void };
  creditLimitText: { (): string; set(value: string): void };
  closingDayText: { (): string; set(value: string): void };
  error(): string;
  changeType(type: AccountType): void;
  save(): Promise<void>;
}

describe('AccountFormPage', () => {
  let accounts: AccountRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    TestBed.configureTestingModule({
      providers: [{ provide: NavController, useValue: { navigateBack: vi.fn() } }],
    }).overrideTemplate(AccountFormPage, '');
    accounts = TestBed.inject(AccountRepository);
  });

  async function open(id?: string): Promise<Form> {
    const fixture = TestBed.createComponent(AccountFormPage);
    fixture.componentRef.setInput('id', id);
    await fixture.componentInstance.ngOnInit();
    return fixture.componentInstance as unknown as Form;
  }

  it('stores the amount owed in a new debt as a negative balance', async () => {
    const form = await open();
    form.name.set('Card');
    form.currency.set('EUR');
    form.openingBalanceText.set('300');
    form.changeType('credit_card');
    await form.save();

    expect(await accounts.list()).toMatchObject([{ type: 'credit_card', balance: -30_000 }]);
  });

  it('edits a debt without changing its balance', async () => {
    await accounts.save(CARD);
    const form = await open(CARD.id);
    expect(form.openingBalanceText()).toBe('300.00');

    await form.save();

    expect(await accounts.list()).toMatchObject([{ balance: CARD.openingBalance }]);
  });

  it('keeps the balance when an existing account becomes a debt', async () => {
    await accounts.save({ ...WALLET, openingBalance: -500 });
    const form = await open(WALLET.id);
    form.changeType('debt');
    expect(form.openingBalanceText()).toBe('5.00');

    await form.save();

    expect(await accounts.list()).toMatchObject([{ type: 'debt', balance: -500 }]);
  });

  it('stores the limit and the closing day of a card', async () => {
    await accounts.save(CARD);
    const form = await open(CARD.id);
    form.creditLimitText.set('500');
    form.closingDayText.set('20');
    await form.save();

    expect(await accounts.list()).toMatchObject([{ creditLimit: 50_000, closingDay: 20 }]);
    const reopened = await open(CARD.id);
    expect(reopened.creditLimitText()).toBe('500.00');
    expect(reopened.closingDayText()).toBe('20');
  });

  it('forgets the limit and the closing day of an account that is no longer a card', async () => {
    await accounts.save({ ...CARD, creditLimit: 50_000, closingDay: 20 });
    const form = await open(CARD.id);
    form.changeType('debt');
    await form.save();

    expect(await accounts.list()).toMatchObject([{ creditLimit: null, closingDay: null }]);
  });

  it.each([
    ['0', '', 'credit limit'],
    ['', '32', 'closing day'],
  ])('rejects the limit "%s" with the closing day "%s"', async (limit, day, message) => {
    await accounts.save(CARD);
    const form = await open(CARD.id);
    form.creditLimitText.set(limit);
    form.closingDayText.set(day);
    await form.save();

    expect(form.error()).toContain(message);
  });

  it('does not store a negative zero in a debt without balance', async () => {
    await accounts.save({ ...CARD, openingBalance: 0 });

    expect((await open(CARD.id)).openingBalanceText()).toBe('0.00');
  });
});
