import { Component, OnInit, inject, input, signal } from '@angular/core';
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
import { BudgetRepository } from './budget.repository';

const LIST_URL = '/tabs/budgets';

/** Form to create a budget, change its limit or delete it. */
@Component({
  selector: 'app-budget-form',
  imports: [FormsModule, IonicModule],
  templateUrl: 'budget-form.page.html',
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
  protected readonly loaded = signal(false);
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    const budgets = await this.repository.listStatus(monthOf(today()));
    const budget = budgets.find(({ id }) => id === this.id());
    const accountCurrencies = (await this.accounts.list()).map(({ currency }) => currency);
    this.currencies.set([...new Set(accountCurrencies.concat(budget?.currency ?? []))]);
    this.categories.set(
      (await this.categoryRepository.list()).filter(({ type }) => type === 'expense'),
    );
    if (budget) {
      this.categoryId.set(budget.categoryId);
      this.currency.set(budget.currency);
      this.limitText.set(toAmountText(budget.monthlyLimit, budget.currency));
    } else if (this.currencies().length === 1) {
      this.currency.set(this.currencies()[0]);
    }
    this.loaded.set(true);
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
    const monthlyLimit = parseAmount(this.limitText(), currency);
    if (monthlyLimit === null || monthlyLimit <= 0) {
      throw new InvalidInputError('Enter a valid limit, without thousands separators');
    }
    return { id: this.id() ?? crypto.randomUUID(), categoryId, currency, monthlyLimit };
  }
}
