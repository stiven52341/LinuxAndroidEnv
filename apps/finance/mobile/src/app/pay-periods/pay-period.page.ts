import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonRouterLink,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { budgetTitle } from '../budgets/budget';
import { formatDateRange } from '../shared/dates';
import { MoneyPipe } from '../shared/money.pipe';
import { Interval } from '../shared/schedule';
import { PeriodPlan } from './pay-period';
import { PayPeriodRepository } from './pay-period.repository';

/** Money of a pay period, the expenses planned in it and what is left. */
@Component({
  selector: 'app-pay-period',
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonFooter,
    IonHeader,
    IonItem,
    IonLabel,
    IonList,
    IonRouterLink,
    IonTitle,
    IonToolbar,
    MoneyPipe,
    RouterLink,
  ],
  templateUrl: 'pay-period.page.html',
})
export class PayPeriodPage implements ViewWillEnter {
  private readonly repository = inject(PayPeriodRepository);

  /** Id of the pay period, from the route. */
  readonly id = input.required<string>();
  /** First day of the interval to show, from the route. */
  readonly start = input.required<string>();

  protected readonly plan = signal<PeriodPlan | undefined>(undefined);
  protected readonly title = budgetTitle;
  protected readonly loaded = signal(false);
  /** Where the budget form returns, so that the user sees the new amount left. */
  protected readonly returnTo = computed(() => `/pay-periods/${this.id()}/${this.start()}`);

  async ionViewWillEnter(): Promise<void> {
    this.plan.set(await this.repository.findPlan(this.id(), this.start()));
    this.loaded.set(true);
  }

  protected daysOf({ start, end }: Interval): string {
    return formatDateRange(start, end);
  }
}
