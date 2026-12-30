import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonProgressBar,
  IonRouterLink,
  IonText,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { formatDateRange, monthOf, today } from '../shared/dates';
import { proportion, subtractAmounts } from '../shared/money';
import { MoneyPipe } from '../shared/money.pipe';
import { MonthPickerComponent } from '../shared/month-picker.component';
import { PeriodPlan } from '../pay-periods/pay-period';
import { PayPeriodRepository } from '../pay-periods/pay-period.repository';
import { BudgetStatus, budgetTitle, groupByInterval, isExceeded } from './budget';
import { Interval, isWithin } from '../shared/schedule';
import { BudgetRepository } from './budget.repository';

/** Pay periods of a month and its budgets, grouped by their days and compared with the expenses. */
@Component({
  selector: 'app-budgets',
  imports: [
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonProgressBar,
    IonRouterLink,
    IonText,
    IonTitle,
    IonToolbar,
    MoneyPipe,
    MonthPickerComponent,
    RouterLink,
  ],
  templateUrl: 'budgets.page.html',
  styleUrl: 'budgets.page.scss',
})
export class BudgetsPage implements ViewWillEnter {
  private readonly repository = inject(BudgetRepository);
  private readonly payPeriods = inject(PayPeriodRepository);

  protected readonly month = signal(monthOf(today()));
  protected readonly budgets = signal<BudgetStatus[]>([]);
  protected readonly plans = signal<PeriodPlan[]>([]);
  protected readonly groups = computed(() => groupByInterval(this.budgets()));
  protected readonly loaded = signal(false);
  protected readonly isExceeded = isExceeded;
  protected readonly title = budgetTitle;
  protected readonly subtract = subtractAmounts;
  protected readonly proportion = proportion;

  ionViewWillEnter(): Promise<void> {
    return this.show(this.month());
  }

  protected intervalLabel(interval: Interval): string {
    const days = formatDateRange(interval.start, interval.end);
    return isWithin(today(), interval) ? `${days} · Current` : days;
  }

  protected async show(month: string): Promise<void> {
    this.month.set(month);
    this.plans.set(await this.payPeriods.listPlans(month));
    this.budgets.set(await this.repository.listStatus(month));
    this.loaded.set(true);
  }
}
