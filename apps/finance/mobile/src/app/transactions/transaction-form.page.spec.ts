import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavController, ToastController } from '@ionic/angular/lazy';
import { vi } from 'vitest';

import { Database } from '../database/database';
import { BudgetRepository } from '../budgets/budget.repository';
import { RecurringTransactionRepository } from '../recurring/recurring-transaction.repository';
import { ConfirmService } from '../shared/confirm.service';
import { monthOf, today } from '../shared/dates';
import { FOOD_BUDGET, FOOD_ID, WALLET, expense, saveAccounts } from '../../testing/fixtures';
import { MemoryDatabase } from '../../testing/memory-database';
import { TransactionFormPage } from './transaction-form.page';
import { TransactionRepository } from './transaction.repository';

/** Gives the tests access to what the template uses. */
type Form = Pick<TransactionFormPage, 'id'> & {
  accountId: { set(value: string): void };
  categoryId: { set(value: string): void; (): string };
  amountText: { set(value: string): void; (): string };
  frequency: { set(value: string): void };
  error(): string;
  changeType(type: string): void;
  save(): Promise<void>;
  delete(id: string): Promise<void>;
};

describe('TransactionFormPage', () => {
  const navigation = { navigateBack: vi.fn() };
  const toasts = { create: vi.fn() };
  const confirm = { confirmDeletion: vi.fn() };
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
      ],
    }).overrideTemplate(TransactionFormPage, '');
    await saveAccounts();
  });

  async function open(id?: string): Promise<void> {
    fixture = TestBed.createComponent(TransactionFormPage);
    fixture.componentRef.setInput('id', id);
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
});
