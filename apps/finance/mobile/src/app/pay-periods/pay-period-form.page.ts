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
import { ConfirmService } from '../shared/confirm.service';
import { addDays, today } from '../shared/dates';
import { DaysPickerComponent } from '../shared/days-picker.component';
import { InvalidInputError, requireText, toFormError } from '../shared/form-error';
import { parseAmount, toAmountText } from '../shared/money';
import { Interval, halfMonthOf, toSchedule } from '../shared/schedule';
import { PayPeriod } from './pay-period';
import { PayPeriodRepository } from './pay-period.repository';

const LIST_URL = '/tabs/budgets';
const DAYS_AFTER_FIRST = 14;

/** Form to create, edit or delete a pay period. */
@Component({
  selector: 'app-pay-period-form',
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
  templateUrl: 'pay-period-form.page.html',
})
export class PayPeriodFormPage implements OnInit {
  private readonly repository = inject(PayPeriodRepository);
  private readonly accounts = inject(AccountRepository);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the pay period to edit, from the route. Not present when creating one. */
  readonly id = input<string>();

  protected readonly currencies = signal<string[]>([]);
  protected readonly currency = signal('');
  protected readonly amountText = signal('');
  protected readonly startDate = signal('');
  protected readonly endDate = signal('');
  protected readonly repeatsMonthly = signal(false);
  protected readonly loaded = signal(false);
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    const periods = await this.repository.list();
    const period = periods.find(({ id }) => id === this.id());
    const accountCurrencies = (await this.accounts.list()).map(({ currency }) => currency);
    this.currencies.set([...new Set(accountCurrencies.concat(period?.currency ?? []))]);
    if (period) {
      this.currency.set(period.currency);
      this.amountText.set(toAmountText(period.amount, period.currency));
      this.startDate.set(period.startDate);
      this.endDate.set(period.endDate);
      this.repeatsMonthly.set(period.repeatsMonthly);
    } else {
      this.currency.set(periods.at(-1)?.currency ?? this.currencies()[0] ?? '');
      const { start, end } = suggestInterval(periods);
      this.startDate.set(start);
      this.endDate.set(end);
    }
    this.loaded.set(true);
  }

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      const period = this.toPayPeriod();
      await this.repository.save(period);
      await this.navigation.navigateBack(LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }

  protected async delete(id: string): Promise<void> {
    if (await this.confirm.confirmDeletion('Delete this pay period?', 'Your budgets are kept.')) {
      await this.repository.delete(id);
      await this.navigation.navigateBack(LIST_URL);
    }
  }

  private toPayPeriod(): PayPeriod {
    const currency = requireText(this.currency(), 'Choose a currency');
    const amount = parseAmount(this.amountText(), currency);
    if (amount === null || amount <= 0) {
      throw new InvalidInputError('Enter how much money you will have');
    }
    const schedule = toSchedule(this.startDate(), this.endDate(), this.repeatsMonthly());
    return { id: this.id() ?? crypto.randomUUID(), currency, amount, ...schedule };
  }
}

/** Days after the last pay period, or the current half of the month if there is none. */
function suggestInterval(periods: PayPeriod[]): Interval {
  const last = periods.at(-1);
  if (!last || last.repeatsMonthly) {
    return halfMonthOf(today());
  }
  const start = addDays(last.endDate, 1);
  return { start, end: addDays(start, DAYS_AFTER_FIRST) };
}
