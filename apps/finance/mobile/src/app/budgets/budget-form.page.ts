import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule, NavController } from '@ionic/angular/lazy';

import { AccountRepository } from '../accounts/account.repository';
import { Category } from '../categories/category';
import { CategoryRepository } from '../categories/category.repository';
import { ConfirmService } from '../shared/confirm.service';
import { monthOf, today } from '../shared/dates';
import { InvalidInputError, requireText, toFormError } from '../shared/form-error';
import { parseAmount, toAmountText } from '../shared/money';
import { Budget } from './budget';
import { BudgetInterval, halfMonthOf, intervalPresets, toSchedule } from './budget-interval';
import { BudgetRepository } from './budget.repository';

const LIST_URL = '/tabs/budgets';

/** Form to create, edit or delete a budget. */
@Component({
  selector: 'app-budget-form',
  imports: [FormsModule, IonicModule],
  templateUrl: 'budget-form.page.html',
  styleUrl: 'budget-form.page.scss',
})
export class BudgetFormPage implements OnInit {
  private readonly repository = inject(BudgetRepository);
  private readonly accounts = inject(AccountRepository);
  private readonly categoryRepository = inject(CategoryRepository);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the budget to edit, from the route. Not present when creating one. */
  readonly id = input<string>();

  protected readonly categories = signal<Category[]>([]);
  protected readonly currencies = signal<string[]>([]);
  protected readonly categoryId = signal('');
  protected readonly currency = signal('');
  protected readonly limitText = signal('');
  protected readonly startDate = signal(halfMonthOf(today()).start);
  protected readonly endDate = signal(halfMonthOf(today()).end);
  protected readonly repeatsMonthly = signal(true);
  /** Shortcuts for the month of the chosen first day. */
  protected readonly presets = computed(() =>
    intervalPresets(monthOf(this.startDate() || today())),
  );
  protected readonly loaded = signal(false);
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    const id = this.id();
    const budget = id ? await this.repository.find(id) : undefined;
    const accountCurrencies = (await this.accounts.list()).map(({ currency }) => currency);
    this.currencies.set([...new Set(accountCurrencies.concat(budget?.currency ?? []))]);
    this.categories.set(
      (await this.categoryRepository.list()).filter(({ type }) => type === 'expense'),
    );
    if (budget) {
      this.categoryId.set(budget.categoryId);
      this.currency.set(budget.currency);
      this.limitText.set(toAmountText(budget.limit, budget.currency));
      this.startDate.set(budget.startDate);
      this.endDate.set(budget.endDate);
      this.repeatsMonthly.set(budget.repeatsMonthly);
    } else if (this.currencies().length === 1) {
      this.currency.set(this.currencies()[0]);
    }
    this.loaded.set(true);
  }

  protected isChosen({ start, end }: BudgetInterval): boolean {
    return start === this.startDate() && end === this.endDate();
  }

  protected choose({ start, end }: BudgetInterval): void {
    this.startDate.set(start);
    this.endDate.set(end);
  }

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      await this.repository.save(this.toBudget());
      await this.navigation.navigateBack(LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }

  protected async delete(id: string): Promise<void> {
    if (await this.confirm.confirmDeletion('Delete this budget?', 'Your expenses are kept.')) {
      await this.repository.delete(id);
      await this.navigation.navigateBack(LIST_URL);
    }
  }

  private toBudget(): Budget {
    const categoryId = requireText(this.categoryId(), 'Choose a category');
    const currency = requireText(this.currency(), 'Choose a currency');
    const limit = parseAmount(this.limitText(), currency);
    if (limit === null || limit <= 0) {
      throw new InvalidInputError('Enter a valid limit, without thousands separators');
    }
    const schedule = toSchedule(this.startDate(), this.endDate(), this.repeatsMonthly());
    return { id: this.id() ?? crypto.randomUUID(), categoryId, currency, limit, ...schedule };
  }
}
