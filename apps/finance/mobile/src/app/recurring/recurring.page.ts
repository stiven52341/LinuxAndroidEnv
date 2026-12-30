import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonRouterLink,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { Frequency } from '../shared/dates';
import { MoneyPipe } from '../shared/money.pipe';
import { RecurringListItem, nextDate } from './recurring-transaction';
import { RecurringTransactionRepository } from './recurring-transaction.repository';

/** Recurring transactions and when each one happens next. */
@Component({
  selector: 'app-recurring',
  imports: [
    DatePipe,
    IonBackButton,
    IonButtons,
    IonContent,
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
  templateUrl: 'recurring.page.html',
})
export class RecurringPage implements ViewWillEnter {
  private readonly repository = inject(RecurringTransactionRepository);

  protected readonly items = signal<RecurringListItem[]>([]);
  protected readonly nextDate = nextDate;
  protected readonly loaded = signal(false);
  protected readonly frequencyLabels: Record<Frequency, string> = {
    weekly: 'Every week',
    monthly: 'Every month',
    yearly: 'Every year',
  };

  async ionViewWillEnter(): Promise<void> {
    this.items.set(await this.repository.list());
    this.loaded.set(true);
  }
}
