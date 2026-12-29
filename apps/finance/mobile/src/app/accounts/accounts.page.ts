import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ViewWillEnter } from '@ionic/angular/lazy';

import { MoneyPipe } from '../shared/money.pipe';
import { AccountWithBalance, groupAccounts, totalsByCurrency } from './account';
import { accountTypeInfo } from './account-type';
import { AccountRepository } from './account.repository';

/** Accounts with their balances. */
@Component({
  selector: 'app-accounts',
  imports: [IonicModule, MoneyPipe, RouterLink],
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
    // Subtracting avoids the negative zero that changing the sign would produce.
    return isDebt ? 0 - balance : balance;
  }

  async ionViewWillEnter(): Promise<void> {
    this.accounts.set(await this.repository.list());
    this.loaded.set(true);
  }
}
