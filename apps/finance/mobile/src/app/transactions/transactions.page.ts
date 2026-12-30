import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonRouterLink,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { AccountRepository } from '../accounts/account.repository';
import { formatDate, monthOf, today } from '../shared/dates';
import { MoneyPipe } from '../shared/money.pipe';
import { MonthPickerComponent } from '../shared/month-picker.component';
import { TransactionListItem, groupByDay } from './transaction';
import { TransactionRepository } from './transaction.repository';

/** Transactions of a month. */
@Component({
  selector: 'app-transactions',
  imports: [
    IonButton,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonRouterLink,
    IonTitle,
    IonToolbar,
    MoneyPipe,
    MonthPickerComponent,
    RouterLink,
  ],
  templateUrl: 'transactions.page.html',
  styleUrl: 'transactions.page.scss',
})
export class TransactionsPage implements ViewWillEnter {
  private readonly transactions = inject(TransactionRepository);
  private readonly accounts = inject(AccountRepository);

  protected readonly month = signal(monthOf(today()));
  protected readonly items = signal<TransactionListItem[]>([]);
  protected readonly days = computed(() => groupByDay(this.items()));
  protected readonly loaded = signal(false);
  protected readonly hasAccounts = signal(true);

  async ionViewWillEnter(): Promise<void> {
    this.hasAccounts.set((await this.accounts.list()).length > 0);
    await this.show(this.month());
  }

  protected dayLabel(date: string): string {
    return date === today() ? 'Today' : formatDate(date);
  }

  protected async show(month: string): Promise<void> {
    this.month.set(month);
    this.items.set(await this.transactions.listByMonth(month));
    this.loaded.set(true);
  }
}
