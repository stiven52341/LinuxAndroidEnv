import { Component, OnInit, inject, input, signal } from '@angular/core';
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
  IonList,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import { AccountRepository } from '../accounts/account.repository';
import { Category } from '../categories/category';
import { CategoryRepository } from '../categories/category.repository';
import { ConfirmService } from '../shared/confirm.service';
import { today } from '../shared/dates';
import { DaysPickerComponent } from '../shared/days-picker.component';
import { InvalidInputError, requireText, toFormError } from '../shared/form-error';
import { parseAmount, toAmountText } from '../shared/money';
import { Budget } from './budget';
import { halfMonthOf, toSchedule } from '../shared/schedule';
import { BudgetRepository } from './budget.repository';

const LIST_URL = '/tabs/budgets';

/** Form to create, edit or delete a budget. */
@Component({
  selector: 'app-budget-form',
  imports: [
    DaysPickerComponent,
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonFooter,
    IonHeader,
    IonInput,
    IonItem,
    IonList,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToolbar,
  ],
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
  /** Values for a new budget, from the pay period that opens the form. */
  readonly from = input<string>();
  readonly to = input<string>();
  readonly currencyCode = input<string>();
  readonly repeats = input<string>();
  /** Page to open at the end. */
  readonly returnTo = input<string>();

  protected readonly categories = signal<Category[]>([]);
  protected readonly currencies = signal<string[]>([]);
  protected readonly label = signal('');
  protected readonly categoryId = signal('');
  protected readonly currency = signal('');
  protected readonly limitText = signal('');
  protected readonly startDate = signal(halfMonthOf(today()).start);
  protected readonly endDate = signal(halfMonthOf(today()).end);
  protected readonly repeatsMonthly = signal(true);
  protected readonly loaded = signal(false);
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    const id = this.id();
    const budget = id ? await this.repository.find(id) : undefined;
    const accountCurrencies = (await this.accounts.list()).map(({ currency }) => currency);
    this.currencies.set([
      ...new Set(accountCurrencies.concat(budget?.currency ?? this.currencyCode() ?? [])),
    ]);
    this.categories.set(
      (await this.categoryRepository.list()).filter(({ type }) => type === 'expense'),
    );
    if (budget) {
      this.label.set(budget.label);
      this.categoryId.set(budget.categoryId);
      this.currency.set(budget.currency);
      this.limitText.set(toAmountText(budget.limit, budget.currency));
      this.startDate.set(budget.startDate);
      this.endDate.set(budget.endDate);
      this.repeatsMonthly.set(budget.repeatsMonthly);
    } else {
      this.fillNew();
    }
    this.loaded.set(true);
  }

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      await this.repository.save(this.toBudget());
      await this.navigation.navigateBack(this.returnTo() ?? LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }

  protected async delete(id: string): Promise<void> {
    if (await this.confirm.confirmDeletion('Delete this budget?', 'Your expenses are kept.')) {
      await this.repository.delete(id);
      await this.navigation.navigateBack(this.returnTo() ?? LIST_URL);
    }
  }

  private fillNew(): void {
    const onlyCurrency = this.currencies().length === 1 ? this.currencies()[0] : '';
    this.currency.set(this.currencyCode() ?? onlyCurrency);
    const from = this.from();
    const to = this.to();
    if (from && to) {
      this.startDate.set(from);
      this.endDate.set(to);
      this.repeatsMonthly.set(this.repeats() === 'true');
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
    return {
      id: this.id() ?? crypto.randomUUID(),
      label: this.label().trim(),
      categoryId,
      currency,
      limit,
      ...schedule,
    };
  }
}
