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
  IonRouterLink,
  IonText,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { formatShortDate, today } from '../shared/dates';
import { negateAmount } from '../shared/money';
import { MoneyPipe } from '../shared/money.pipe';
import { AccountWithBalance, groupAccounts, totalsByCurrency } from './account';
import { accountTypeInfo } from './account-type';
import { AccountRepository } from './account.repository';
import { availableCredit, nextClosingDate } from './credit-card';

/** Accounts with their balances. */
@Component({
  selector: 'app-accounts',
  imports: [
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonRouterLink,
    IonText,
    IonTitle,
    IonToolbar,
    MoneyPipe,
    RouterLink,
  ],
  templateUrl: 'accounts.page.html',
})
export class AccountsPage implements ViewWillEnter {
  private readonly repository = inject(AccountRepository);

  protected readonly accounts = signal<AccountWithBalance[]>([]);
  protected readonly totals = computed(() => totalsByCurrency(this.accounts()));
  protected readonly groups = computed(() => groupAccounts(this.accounts()));
  protected readonly typeInfo = accountTypeInfo;
  protected readonly loaded = signal(false);

  /** Amount to show in a group: debts are shown as the positive amount that is owed. */
  protected shownAmount(balance: number, isDebt: boolean): number {
    return isDebt ? negateAmount(balance) : balance;
  }

  /** Credit left in a card, or how much it is over its limit. */
  protected available(account: AccountWithBalance): { amount: number; isOver: boolean } | null {
    const credit = availableCredit(account);
    if (credit === null) {
      return null;
    }
    const isOver = credit < 0;
    return { amount: isOver ? negateAmount(credit) : credit, isOver };
  }

  protected closingDate(closingDay: number): string {
    return formatShortDate(nextClosingDate(closingDay, today()));
  }

  async ionViewWillEnter(): Promise<void> {
    this.accounts.set(await this.repository.list());
    this.loaded.set(true);
  }
}
