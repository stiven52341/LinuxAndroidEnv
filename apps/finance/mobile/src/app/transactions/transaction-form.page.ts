import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  NavController,
  ToastController,
} from '@ionic/angular';

import { Account, isDebtAccount } from '../accounts/account';
import { AccountRepository } from '../accounts/account.repository';
import { NamedBudget, budgetTitle, isExceeded } from '../budgets/budget';
import { covers, isWithin } from '../shared/schedule';
import { BudgetRepository } from '../budgets/budget.repository';
import { Category } from '../categories/category';
import { CategoryRepository } from '../categories/category.repository';
import { RecurringTransaction, nextDate } from '../recurring/recurring-transaction';
import { RecurringTransactionRepository } from '../recurring/recurring-transaction.repository';
import { PaymentReminders } from '../payments/payment-reminders.service';
import { PaymentRepository } from '../payments/payment.repository';
import { ConfirmService } from '../shared/confirm.service';
import { Frequency, formatDateRange, monthOf, today } from '../shared/dates';
import { InvalidInputError, requireText, toFormError } from '../shared/form-error';
import { formatAmount, toAmountText } from '../shared/money';
import { Transaction, TransactionDetails, TransactionType } from './transaction';
import {
  TransactionDraft,
  needsDebtAmount,
  needsDestinationAmount,
  toDetails,
} from './transaction-draft';
import { TransactionRepository } from './transaction.repository';

const LIST_URL = '/tabs/transactions';
const PAYMENTS_URL = '/payments';
const RECURRING_URL = '/recurring';
const TOAST_MILLISECONDS = 5000;

/**
 * Form to create, edit or delete a transaction, once or recurring. It also records the transaction
 * of a payment, which is marked as paid when it is saved.
 */
@Component({
  selector: 'app-transaction-form',
  imports: [
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonFooter,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: 'transaction-form.page.html',
  styleUrl: 'transaction-form.page.scss',
})
export class TransactionFormPage implements OnInit {
  private readonly transactions = inject(TransactionRepository);
  private readonly recurring = inject(RecurringTransactionRepository);
  private readonly accountRepository = inject(AccountRepository);
  private readonly categoryRepository = inject(CategoryRepository);
  private readonly budgets = inject(BudgetRepository);
  private readonly payments = inject(PaymentRepository);
  private readonly reminders = inject(PaymentReminders);
  private readonly navigation = inject(NavController);
  private readonly toasts = inject(ToastController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the transaction to edit, from the route. Not present when creating one. */
  readonly id = input<string>();
  /** Id of the recurring transaction to edit, from the route. */
  readonly recurringId = input<string>();
  /** Type chosen at first in a new transaction, from the query. */
  readonly newType = input<TransactionType>();
  /** Id of the payment that is being made, from the query. Only present together with its month. */
  readonly paymentId = input<string>();
  /** Month of the last day to pay, from the query. */
  readonly dueMonth = input<string>();

  protected readonly accounts = signal<Account[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly type = signal<TransactionType>('expense');
  protected readonly accountId = signal('');
  protected readonly categoryId = signal('');
  private readonly budgetList = signal<NamedBudget[]>([]);
  /** Budget chosen by the user. It stops being valid if the date or the account change. */
  private readonly chosenBudgetId = signal('');
  protected readonly destinationAccountId = signal('');
  protected readonly amountText = signal('');
  protected readonly destinationAmountText = signal('');
  protected readonly debtAccountId = signal('');
  protected readonly debtAmountText = signal('');
  protected readonly date = signal(today());
  protected readonly note = signal('');
  protected readonly frequency = signal<Frequency | 'none'>('none');
  protected readonly error = signal('');
  protected readonly saving = signal(false);

  protected readonly returnUrl = computed(() => {
    if (this.recurringId()) {
      return RECURRING_URL;
    }
    return this.paymentId() ? PAYMENTS_URL : LIST_URL;
  });
  protected readonly title = computed(() => {
    if (this.recurringId()) {
      return 'Edit recurring';
    }
    if (this.id()) {
      return 'Edit transaction';
    }
    return this.paymentId() ? 'Mark paid' : 'New transaction';
  });
  protected readonly dateLabel = computed(() => {
    if (this.recurringId()) {
      return 'Next date';
    }
    return this.frequency() === 'none' ? 'Date' : 'First date';
  });
  protected readonly availableCategories = computed(() =>
    this.categories().filter(({ type }) => type === this.type()),
  );
  protected readonly debts = computed(() => this.accounts().filter(isDebtAccount));
  protected readonly moneyAccounts = computed(() =>
    this.accounts().filter((account) => !isDebtAccount(account)),
  );
  /** Purchases can be made with a credit card, but transfers and payments of debts cannot. */
  protected readonly sourceAccounts = computed(() =>
    this.type() === 'transfer' || (this.type() === 'expense' && this.debtAccountId())
      ? this.moneyAccounts()
      : this.accounts(),
  );
  protected readonly currency = computed(() => this.currencyOf(this.accountId()));
  /** Budgets that an expense with this date and currency can belong to. */
  protected readonly availableBudgets = computed(() =>
    this.type() === 'expense'
      ? this.budgetList().filter(
          (budget) =>
            budget.currency === this.currency() &&
            this.date() !== '' &&
            covers(budget, this.date()),
        )
      : [],
  );
  /** The budget chosen by the user, or empty. The app must never choose one by itself. */
  protected readonly budgetId = computed(() =>
    this.availableBudgets().some(({ id }) => id === this.chosenBudgetId())
      ? this.chosenBudgetId()
      : '',
  );
  protected readonly budgetTitle = budgetTitle;
  protected readonly destinationCurrency = computed(() =>
    this.currencyOf(this.destinationAccountId()),
  );
  protected readonly changesCurrency = computed(() =>
    needsDestinationAmount(this.draft(), this.accounts()),
  );
  protected readonly debtCurrency = computed(() => this.currencyOf(this.debtAccountId()));
  protected readonly debtChangesCurrency = computed(() =>
    needsDebtAmount(this.draft(), this.accounts()),
  );
  private readonly draft = computed<TransactionDraft>(() => ({
    type: this.type(),
    accountId: this.accountId(),
    categoryId: this.categoryId(),
    budgetId: this.budgetId(),
    destinationAccountId: this.destinationAccountId(),
    amountText: this.amountText(),
    destinationAmountText: this.destinationAmountText(),
    debtAccountId: this.debtAccountId(),
    debtAmountText: this.debtAmountText(),
    note: this.note(),
  }));

  /** Recurring transaction as it was when the form was opened. */
  private rule?: RecurringTransaction;

  async ngOnInit(): Promise<void> {
    this.accounts.set(await this.accountRepository.list());
    this.categories.set(await this.categoryRepository.list());
    this.budgetList.set(await this.budgets.list());
    this.type.set(this.newType() ?? 'expense');
    if (this.accounts().length === 1) {
      this.accountId.set(this.accounts()[0].id);
    }
    const id = this.id();
    const paymentId = this.paymentId();
    const recurringId = this.recurringId();
    const transaction = id ? await this.transactions.find(id) : undefined;
    if (transaction) {
      this.fill(transaction);
    } else if (recurringId) {
      await this.fillRecurring(recurringId);
    } else if (paymentId) {
      await this.fillPayment(paymentId);
    }
  }

  protected changeType(type: TransactionType): void {
    this.type.set(type);
    if (!this.availableCategories().some(({ id }) => id === this.categoryId())) {
      this.categoryId.set('');
    }
    this.clearUnavailableAccount();
  }

  protected chooseDebt(debtAccountId: string): void {
    this.debtAccountId.set(debtAccountId);
    this.clearUnavailableAccount();
  }

  protected changeCategory(categoryId: string): void {
    this.categoryId.set(categoryId);
    this.chosenBudgetId.set('');
  }

  /** A budget has a category, so choosing it also chooses the category. */
  protected chooseBudget(budgetId: string): void {
    this.chosenBudgetId.set(budgetId);
    const budget = this.availableBudgets().find(({ id }) => id === budgetId);
    if (budget) {
      this.categoryId.set(budget.categoryId);
    }
  }

  protected async save(): Promise<void> {
    this.error.set('');
    this.saving.set(true);
    try {
      const details = toDetails(this.draft(), this.accounts());
      const date = requireText(this.date(), 'Choose a date');
      await this.store(details, date);
      await this.warnIfBudgetExceeded(details, date);
      await this.navigation.navigateBack(this.returnUrl());
    } catch (error) {
      this.error.set(toFormError(error));
    } finally {
      this.saving.set(false);
    }
  }

  /** For payments that are already in the transactions, such as the recurring ones. */
  protected async markPaidOnly(): Promise<void> {
    await this.markPaid();
    await this.navigation.navigateBack(PAYMENTS_URL);
  }

  protected async delete(id: string): Promise<void> {
    if (await this.confirm.confirmDeletion('Delete this transaction?')) {
      await this.transactions.delete(id);
      await this.navigation.navigateBack(LIST_URL);
    }
  }

  protected async stopRepeating(recurringId: string): Promise<void> {
    const confirmed = await this.confirm.confirm(
      'Stop repeating this transaction?',
      'The transactions already created are kept.',
      'Stop',
    );
    if (confirmed) {
      await this.recurring.delete(recurringId);
      await this.navigation.navigateBack(RECURRING_URL);
    }
  }

  private clearUnavailableAccount(): void {
    if (!this.sourceAccounts().some(({ id }) => id === this.accountId())) {
      this.accountId.set('');
    }
  }

  private async store(details: TransactionDetails, date: string): Promise<void> {
    if (this.rule) {
      await this.updateRecurring(this.rule, details, date);
      return;
    }
    const transaction = { ...details, id: this.id() ?? crypto.randomUUID(), date };
    if (this.paymentId()) {
      await this.markPaid(transaction);
      return;
    }
    const frequency = this.frequency();
    if (frequency === 'none') {
      await this.transactions.save(transaction);
      return;
    }
    await this.recurring.create(newRule(details, frequency, date));
    await this.recurring.createDue(today());
  }

  /** The occurrences only move if their dates change, so one of the 31st stays on that day. */
  private async updateRecurring(
    rule: RecurringTransaction,
    details: TransactionDetails,
    date: string,
  ): Promise<void> {
    const frequency = this.frequency();
    if (frequency === 'none' || (frequency === rule.frequency && date === nextDate(rule))) {
      await this.recurring.update(rule.id, details);
      return;
    }
    if (date < today()) {
      throw new InvalidInputError('The next date cannot be in the past');
    }
    await this.recurring.replace(rule.id, newRule(details, frequency, date));
    await this.recurring.createDue(today());
  }

  private async markPaid(transaction?: Transaction): Promise<void> {
    await this.payments.markPaid(this.paymentId() ?? '', this.dueMonth() ?? '', transaction);
    await this.reminders.refresh();
  }

  private async fillRecurring(recurringId: string): Promise<void> {
    this.rule = await this.recurring.find(recurringId);
    if (this.rule) {
      this.fill({ ...this.rule, date: nextDate(this.rule) });
      this.frequency.set(this.rule.frequency);
    }
  }

  /**
   * Starts with the values of the last time, because most of them do not change. The budget is not
   * copied: the user must choose it for each expense.
   */
  private async fillPayment(paymentId: string): Promise<void> {
    const last = await this.payments.findLastTransaction(paymentId);
    if (last) {
      this.fill({ ...last, budgetId: null, date: today() });
      return;
    }
    this.note.set((await this.payments.find(paymentId))?.name ?? '');
  }

  private async warnIfBudgetExceeded(details: TransactionDetails, date: string): Promise<void> {
    if (!details.budgetId || this.recurringId()) {
      return;
    }
    const status = (await this.budgets.listStatus(monthOf(date))).find(
      (candidate) =>
        candidate.id === details.budgetId &&
        isWithin(date, candidate.interval) &&
        isExceeded(candidate),
    );
    if (!status) {
      return;
    }
    const spent = formatAmount(status.spent, status.currency);
    const limit = formatAmount(status.limit, status.currency);
    const days = formatDateRange(status.interval.start, status.interval.end);
    const toast = await this.toasts.create({
      message: `${budgetTitle(status)} budget exceeded (${days}): ${spent} of ${limit}`,
      icon: 'warning',
      color: 'warning',
      duration: TOAST_MILLISECONDS,
      position: 'top',
    });
    await toast.present();
  }

  private fill(transaction: Transaction): void {
    this.type.set(transaction.type);
    this.accountId.set(transaction.accountId);
    this.categoryId.set(transaction.categoryId ?? '');
    this.chosenBudgetId.set(transaction.budgetId ?? '');
    this.destinationAccountId.set(transaction.destinationAccountId ?? '');
    this.amountText.set(toAmountText(transaction.amount, this.currency()));
    if (transaction.destinationAmount !== null) {
      this.destinationAmountText.set(
        toAmountText(transaction.destinationAmount, this.destinationCurrency()),
      );
    }
    this.fillDebt(transaction);
    this.date.set(transaction.date);
    this.note.set(transaction.note);
  }

  /**
   * Debts used to be paid with transfers. The debt of one of them is kept, so that changing its type
   * to expense is enough to correct it.
   */
  private fillDebt(transaction: Transaction): void {
    const paidWithTransfer = this.debts().some(({ id }) => id === transaction.destinationAccountId);
    const debtAccountId = paidWithTransfer
      ? transaction.destinationAccountId
      : transaction.debtAccountId;
    const debtAmount = paidWithTransfer ? transaction.destinationAmount : transaction.debtAmount;
    this.debtAccountId.set(debtAccountId ?? '');
    if (debtAmount !== null) {
      this.debtAmountText.set(toAmountText(debtAmount, this.debtCurrency()));
    }
  }

  private currencyOf(accountId: string): string {
    return this.accounts().find(({ id }) => id === accountId)?.currency ?? '';
  }
}

function newRule(
  details: TransactionDetails,
  frequency: Frequency,
  startDate: string,
): RecurringTransaction {
  return { ...details, id: crypto.randomUUID(), frequency, startDate, createdOccurrences: 0 };
}
