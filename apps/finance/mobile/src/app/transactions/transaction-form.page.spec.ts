import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavController, ToastController } from '@ionic/angular';
import { vi } from 'vitest';

import { Database } from '../database/database';
import { AccountRepository } from '../accounts/account.repository';
import { BudgetRepository } from '../budgets/budget.repository';
import { RecurringTransactionRepository } from '../recurring/recurring-transaction.repository';
import { ConfirmService } from '../shared/confirm.service';
import { addDays, monthOf, today } from '../shared/dates';
import { PaymentRepository } from '../payments/payment.repository';
import { PaymentReminders } from '../payments/payment-reminders.service';
import {
  CARD,
  DOLLARS,
  FOOD_BUDGET,
  FOOD_ID,
  HOUSING_ID,
  RENT,
  WALLET,
  expense,
  saveAccounts,
  transfer,
} from '../../testing/fixtures';
import { MemoryDatabase } from '../../testing/memory-database';
import { TransactionFormPage } from './transaction-form.page';
import { TransactionRepository } from './transaction.repository';

/** Gives the tests access to what the template uses. */
type Form = Pick<TransactionFormPage, 'id'> & {
  accountId: { set(value: string): void; (): string };
  debtAccountId(): string;
  chooseDebt(id: string): void;
  moneyAccounts(): { id: string }[];
  categoryId: { set(value: string): void; (): string };
  budgetId(): string;
  chooseBudget(id: string): void;
  changeCategory(id: string): void;
  amountText: { set(value: string): void; (): string };
  frequency: { set(value: string): void };
  error(): string;
  changeType(type: string): void;
  note(): string;
  type(): string;
  save(): Promise<void>;
  markPaidOnly(): Promise<void>;
  delete(id: string): Promise<void>;
  date: { set(value: string): void; (): string };
  stopRepeating(id: string): Promise<void>;
};

describe('TransactionFormPage', () => {
  const navigation = { navigateBack: vi.fn() };
  const toasts = { create: vi.fn() };
  const confirm = { confirm: vi.fn(), confirmDeletion: vi.fn() };
  const reminders = { refresh: vi.fn() };
  let fixture: ComponentFixture<TransactionFormPage>;
  let form: Form;

  beforeEach(async () => {
    vi.resetAllMocks();
    toasts.create.mockResolvedValue({ present: vi.fn() });
    TestBed.configureTestingModule({
      providers: [
        { provide: Database, useValue: await MemoryDatabase.create() },
        { provide: NavController, useValue: navigation },
        { provide: ToastController, useValue: toasts },
        { provide: ConfirmService, useValue: confirm },
        { provide: PaymentReminders, useValue: reminders },
      ],
    }).overrideTemplate(TransactionFormPage, '');
    await saveAccounts();
  });

  async function open(id?: string, query: Record<string, string> = {}): Promise<void> {
    fixture = TestBed.createComponent(TransactionFormPage);
    for (const [name, value] of Object.entries({ id, ...query })) {
      fixture.componentRef.setInput(name, value);
    }
    form = fixture.componentInstance as unknown as Form;
    await fixture.componentInstance.ngOnInit();
  }

  function fillExpense(amount: string): void {
    form.accountId.set(WALLET.id);
    form.categoryId.set(FOOD_ID);
    form.amountText.set(amount);
  }

  function listCurrentMonth() {
    return TestBed.inject(TransactionRepository).listByMonth(monthOf(today()));
  }

  it('saves an expense and returns to the list', async () => {
    await open();
    fillExpense('12.50');
    await form.save();

    expect(await listCurrentMonth()).toMatchObject([{ amount: 1250, categoryName: 'Food' }]);
    expect(navigation.navigateBack).toHaveBeenCalledOnce();
    expect(toasts.create).not.toHaveBeenCalled();
  });

  it('stays open and explains what is wrong', async () => {
    await open();
    fillExpense('twelve');
    await form.save();

    expect(form.error()).toContain('valid amount');
    expect(navigation.navigateBack).not.toHaveBeenCalled();
  });

  it('edits the existing transaction', async () => {
    const original = expense({ date: today() });
    await TestBed.inject(TransactionRepository).save(original);
    await open(original.id);
    expect(form.amountText()).toBe('1.00');

    form.amountText.set('2');
    await form.save();

    expect(await listCurrentMonth()).toMatchObject([{ id: original.id, amount: 200 }]);
  });

  it('clears the category when it does not match the type', async () => {
    await open();
    fillExpense('1');
    form.changeType('income');

    expect(form.categoryId()).toBe('');
  });

  it('warns when the expense exceeds a budget', async () => {
    await TestBed.inject(BudgetRepository).save({
      ...FOOD_BUDGET,
      label: 'Groceries',
      limit: 1_000,
      startDate: today(),
      endDate: today(),
    });
    await open();
    fillExpense('10.01');
    form.chooseBudget(FOOD_BUDGET.id);
    await form.save();

    expect(toasts.create.mock.calls[0][0].message).toContain('Groceries budget exceeded');
  });

  it('does not warn about a budget for other days', async () => {
    await TestBed.inject(BudgetRepository).save({
      ...FOOD_BUDGET,
      startDate: '2020-01-01',
      endDate: '2020-01-15',
      repeatsMonthly: false,
    });
    await open();
    fillExpense('999');
    await form.save();

    expect(toasts.create).not.toHaveBeenCalled();
  });

  describe('with several budgets', () => {
    const current = { ...FOOD_BUDGET, startDate: today(), endDate: today() };

    beforeEach(async () => {
      const budgets = TestBed.inject(BudgetRepository);
      await budgets.save({ ...current, id: 'market', label: 'Market' });
      await budgets.save({ ...current, id: 'restaurants', label: 'Restaurants' });
      await budgets.save({ ...current, id: 'power', label: 'Power', categoryId: HOUSING_ID });
      await open();
      fillExpense('1');
    });

    it('saves the budget chosen by the user', async () => {
      form.chooseBudget('restaurants');
      await form.save();

      expect(await listCurrentMonth()).toMatchObject([{ budgetId: 'restaurants' }]);
    });

    it('never chooses a budget, even if the category has only one', async () => {
      form.changeCategory(HOUSING_ID);
      expect(form.budgetId()).toBe('');
      await form.save();

      expect(await listCurrentMonth()).toMatchObject([{ budgetId: null }]);
    });

    it('can remove the budget', () => {
      form.chooseBudget('market');
      form.chooseBudget('');

      expect(form.budgetId()).toBe('');
    });

    it('chooses the category of the budget', () => {
      form.chooseBudget('power');

      expect(form.categoryId()).toBe(HOUSING_ID);
    });

    it('forgets the budget when the category, the date or the currency do not match', () => {
      form.chooseBudget('market');
      form.changeCategory(FOOD_ID);
      expect(form.budgetId()).toBe('');

      form.chooseBudget('market');
      form.accountId.set(DOLLARS.id);
      expect(form.budgetId()).toBe('');

      form.accountId.set(WALLET.id);
      form.date.set(addDays(today(), 1));
      expect(form.budgetId()).toBe('');
    });

    it('shows the budget of an existing expense', async () => {
      const original = expense({ date: today(), budgetId: 'market' });
      await TestBed.inject(TransactionRepository).save(original);
      await open(original.id);

      expect(form.budgetId()).toBe('market');
    });
  });

  it('creates a recurring transaction with its first occurrence', async () => {
    await open();
    fillExpense('5');
    form.frequency.set('monthly');
    await form.save();

    expect(await listCurrentMonth()).toHaveLength(1);
    expect(await TestBed.inject(RecurringTransactionRepository).list()).toMatchObject([
      { frequency: 'monthly', createdOccurrences: 1 },
    ]);
  });

  it('deletes only after confirmation', async () => {
    const original = expense({ date: today() });
    await TestBed.inject(TransactionRepository).save(original);
    await open(original.id);

    confirm.confirmDeletion.mockResolvedValue(false);
    await form.delete(original.id);
    expect(await listCurrentMonth()).toHaveLength(1);

    confirm.confirmDeletion.mockResolvedValue(true);
    await form.delete(original.id);
    expect(await listCurrentMonth()).toHaveLength(0);
  });

  describe('with a debt', () => {
    beforeEach(() => TestBed.inject(AccountRepository).save(CARD));

    it('records its payment as an expense', async () => {
      await open();
      fillExpense('10');
      form.chooseDebt(CARD.id);
      await form.save();

      expect(await listCurrentMonth()).toMatchObject([
        { type: 'expense', debtAccountId: CARD.id, debtAmount: 1000 },
      ]);
    });

    it('is not offered in transfers nor to pay a debt', async () => {
      await open();
      expect(form.moneyAccounts().map(({ id }) => id)).not.toContain(CARD.id);

      form.accountId.set(CARD.id);
      form.chooseDebt(CARD.id);
      expect(form.accountId()).toBe('');

      form.chooseDebt('');
      form.accountId.set(CARD.id);
      form.changeType('transfer');
      expect(form.accountId()).toBe('');
    });

    it('turns an old transfer that paid it into an expense', async () => {
      const old = transfer({ date: today(), destinationAccountId: CARD.id });
      await TestBed.inject(TransactionRepository).save(old);
      await open(old.id);
      await form.save();
      expect(form.error()).toContain('as an expense');

      form.changeType('expense');
      form.changeCategory(FOOD_ID);
      await form.save();

      expect(await listCurrentMonth()).toMatchObject([
        { id: old.id, type: 'expense', destinationAccountId: null, debtAccountId: CARD.id },
      ]);
    });
  });

  it('starts with the type of a shortcut', async () => {
    await open(undefined, { newType: 'transfer' });

    expect(form.type()).toBe('transfer');
  });

  describe('of a recurring transaction', () => {
    let recurring: RecurringTransactionRepository;
    const next = addDays(today(), 7);

    beforeEach(async () => {
      recurring = TestBed.inject(RecurringTransactionRepository);
      await recurring.create({
        ...expense(),
        id: 'rule',
        frequency: 'weekly',
        startDate: today(),
        createdOccurrences: 0,
      });
      await recurring.createDue(today());
      await open(undefined, { recurringId: 'rule' });
    });

    it('changes the amount without changing the dates or what was created', async () => {
      expect(form.amountText()).toBe('1.00');
      expect(form.date()).toBe(next);
      form.amountText.set('3');
      await form.save();

      expect(await recurring.list()).toMatchObject([
        { id: 'rule', amount: 300, startDate: today(), createdOccurrences: 1 },
      ]);
      expect(await listCurrentMonth()).toMatchObject([{ amount: 100 }]);
      expect(navigation.navigateBack).toHaveBeenCalledWith('/recurring');
    });

    it('continues from the new date', async () => {
      form.date.set(addDays(next, 1));
      form.frequency.set('monthly');
      await form.save();

      expect(await recurring.list()).toMatchObject([
        { frequency: 'monthly', startDate: addDays(next, 1), createdOccurrences: 0 },
      ]);
    });

    it('creates the occurrence of today if the next date is moved to it', async () => {
      form.date.set(today());
      await form.save();

      expect(await listCurrentMonth()).toHaveLength(2);
    });

    it('rejects a next date in the past', async () => {
      form.date.set(addDays(today(), -1));
      await form.save();

      expect(form.error()).toContain('past');
      expect(await recurring.list()).toMatchObject([{ id: 'rule' }]);
    });

    it('stops only after confirmation', async () => {
      confirm.confirm.mockResolvedValue(false);
      await form.stopRepeating('rule');
      expect(await recurring.list()).toHaveLength(1);

      confirm.confirm.mockResolvedValue(true);
      await form.stopRepeating('rule');
      expect(await recurring.list()).toEqual([]);
      expect(await listCurrentMonth()).toHaveLength(1);
    });
  });

  describe('of a payment', () => {
    let payments: PaymentRepository;

    beforeEach(async () => {
      payments = TestBed.inject(PaymentRepository);
      await payments.save(RENT);
    });

    function openPayment(dueMonth: string): Promise<void> {
      return open(undefined, { paymentId: RENT.id, dueMonth });
    }

    it('records the transaction and marks it as paid', async () => {
      await openPayment('2026-01');
      expect(form.note()).toBe('Rent');
      fillExpense('250');
      await form.save();

      expect(await listCurrentMonth()).toMatchObject([{ amount: 25_000, note: 'Rent' }]);
      expect((await payments.find(RENT.id))?.paidMonths).toEqual(['2026-01']);
      expect(reminders.refresh).toHaveBeenCalledOnce();
      expect(navigation.navigateBack).toHaveBeenCalledWith('/payments');
    });

    it('starts with the values of the last time and the date of today', async () => {
      const last = expense({ amount: 25_000, note: 'Flat', date: '2026-01-30' });
      await payments.markPaid(RENT.id, '2026-01', last);
      await openPayment('2026-02');
      expect(form.amountText()).toBe('250.00');
      await form.save();

      const [saved] = await listCurrentMonth();
      expect(saved).toMatchObject({ amount: 25_000, note: 'Flat', date: today() });
      expect(saved.id).not.toBe(last.id);
    });

    it('does not copy the budget of the last time', async () => {
      const budget = { ...FOOD_BUDGET, startDate: today(), endDate: today() };
      await TestBed.inject(BudgetRepository).save(budget);
      await payments.markPaid(RENT.id, '2026-01', expense({ budgetId: budget.id }));
      await openPayment('2026-02');

      expect(form.budgetId()).toBe('');
    });

    it('can be marked as paid without a transaction', async () => {
      await openPayment('2026-01');
      await form.markPaidOnly();

      expect(await listCurrentMonth()).toEqual([]);
      expect((await payments.find(RENT.id))?.paidMonths).toEqual(['2026-01']);
    });
  });
});
