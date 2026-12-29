import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule, NavController, ToastController } from '@ionic/angular/lazy';

import { Account } from '../accounts/account';
import { AccountRepository } from '../accounts/account.repository';
import { budgetTitle, isExceeded } from '../budgets/budget';
import { isWithin } from '../shared/schedule';
import { BudgetRepository } from '../budgets/budget.repository';
import { Category } from '../categories/category';
import { CategoryRepository } from '../categories/category.repository';
import { RecurringTransactionRepository } from '../recurring/recurring-transaction.repository';
import { ConfirmService } from '../shared/confirm.service';
import { Frequency, formatDateRange, monthOf, today } from '../shared/dates';
import { requireText, toFormError } from '../shared/form-error';
import { formatAmount, toAmountText } from '../shared/money';
import { Transaction, TransactionDetails, TransactionType } from './transaction';
import { TransactionDraft, needsDestinationAmount, toDetails } from './transaction-draft';
import { TransactionRepository } from './transaction.repository';

const LIST_URL = '/tabs/transactions';
const TOAST_MILLISECONDS = 5000;

/** Form to create, edit or delete a transaction, and to create a recurring one. */
@Component({
  selector: 'app-transaction-form',
  imports: [FormsModule, IonicModule],
  templateUrl: 'transaction-form.page.html',
  styleUrl: 'transaction-form.page.scss',
})
export class TransactionFormPage implements OnInit {
  private readonly transactions = inject(TransactionRepository);
  private readonly recurring = inject(RecurringTransactionRepository);
  private readonly accountRepository = inject(AccountRepository);
  private readonly categoryRepository = inject(CategoryRepository);
  private readonly budgets = inject(BudgetRepository);
  private readonly navigation = inject(NavController);
  private readonly toasts = inject(ToastController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the transaction to edit, from the route. Not present when creating one. */
  readonly id = input<string>();

  protected readonly accounts = signal<Account[]>([]);
  protected readonly categories = signal<Category[]>([]);
  protected readonly type = signal<TransactionType>('expense');
  protected readonly accountId = signal('');
  protected readonly categoryId = signal('');
  protected readonly destinationAccountId = signal('');
  protected readonly amountText = signal('');
  protected readonly destinationAmountText = signal('');
  protected readonly date = signal(today());
  protected readonly note = signal('');
  protected readonly frequency = signal<Frequency | 'none'>('none');
  protected readonly error = signal('');
  protected readonly saving = signal(false);

  protected readonly availableCategories = computed(() =>
    this.categories().filter(({ type }) => type === this.type()),
  );
  protected readonly currency = computed(() => this.currencyOf(this.accountId()));
  protected readonly destinationCurrency = computed(() =>
    this.currencyOf(this.destinationAccountId()),
  );
  protected readonly changesCurrency = computed(() =>
    needsDestinationAmount(this.draft(), this.accounts()),
  );
  private readonly draft = computed<TransactionDraft>(() => ({
    type: this.type(),
    accountId: this.accountId(),
    categoryId: this.categoryId(),
    destinationAccountId: this.destinationAccountId(),
    amountText: this.amountText(),
    destinationAmountText: this.destinationAmountText(),
    note: this.note(),
  }));

  async ngOnInit(): Promise<void> {
    this.accounts.set(await this.accountRepository.list());
    this.categories.set(await this.categoryRepository.list());
    const id = this.id();
    const transaction = id ? await this.transactions.find(id) : undefined;
    if (transaction) {
      this.fill(transaction);
    } else if (this.accounts().length === 1) {
      this.accountId.set(this.accounts()[0].id);
    }
  }

  protected changeType(type: TransactionType): void {
    this.type.set(type);
    if (!this.availableCategories().some(({ id }) => id === this.categoryId())) {
      this.categoryId.set('');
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
      await this.navigation.navigateBack(LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    } finally {
      this.saving.set(false);
    }
  }

  protected async delete(id: string): Promise<void> {
    if (await this.confirm.confirmDeletion('Delete this transaction?')) {
      await this.transactions.delete(id);
      await this.navigation.navigateBack(LIST_URL);
    }
  }

  private async store(details: TransactionDetails, date: string): Promise<void> {
    const frequency = this.frequency();
    if (frequency === 'none') {
      await this.transactions.save({ ...details, id: this.id() ?? crypto.randomUUID(), date });
      return;
    }
    await this.recurring.create({
      ...details,
      id: crypto.randomUUID(),
      frequency,
      startDate: date,
      createdOccurrences: 0,
    });
    await this.recurring.createDue(today());
  }

  private async warnIfBudgetExceeded(details: TransactionDetails, date: string): Promise<void> {
    if (details.type !== 'expense') {
      return;
    }
    const status = (await this.budgets.listStatus(monthOf(date))).find(
      (candidate) =>
        candidate.categoryId === details.categoryId &&
        candidate.currency === this.currency() &&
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
    this.destinationAccountId.set(transaction.destinationAccountId ?? '');
    this.amountText.set(toAmountText(transaction.amount, this.currency()));
    if (transaction.destinationAmount !== null) {
      this.destinationAmountText.set(
        toAmountText(transaction.destinationAmount, this.destinationCurrency()),
      );
    }
    this.date.set(transaction.date);
    this.note.set(transaction.note);
  }

  private currencyOf(accountId: string): string {
    return this.accounts().find(({ id }) => id === accountId)?.currency ?? '';
  }
}
