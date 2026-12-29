import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ViewWillEnter } from '@ionic/angular/lazy';

import { MoneyPipe } from '../shared/money.pipe';
import { AccountWithBalance } from './account';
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
  protected readonly loaded = signal(false);

  async ionViewWillEnter(): Promise<void> {
    this.accounts.set(await this.repository.list());
    this.loaded.set(true);
  }
}
