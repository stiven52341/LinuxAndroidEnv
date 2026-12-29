import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ViewWillEnter } from '@ionic/angular/lazy';

import { monthOf, today } from '../shared/dates';
import { MoneyPipe } from '../shared/money.pipe';
import { MonthPickerComponent } from '../shared/month-picker.component';
import { BudgetStatus, isExceeded } from './budget';
import { BudgetRepository } from './budget.repository';

/** Budgets compared with the expenses of a month. */
@Component({
  selector: 'app-budgets',
  imports: [IonicModule, MoneyPipe, MonthPickerComponent, RouterLink],
  templateUrl: 'budgets.page.html',
  styleUrl: 'budgets.page.scss',
})
export class BudgetsPage implements ViewWillEnter {
  private readonly repository = inject(BudgetRepository);

  protected readonly month = signal(monthOf(today()));
  protected readonly budgets = signal<BudgetStatus[]>([]);
  protected readonly loaded = signal(false);
  protected readonly isExceeded = isExceeded;

  ionViewWillEnter(): Promise<void> {
    return this.show(this.month());
  }

  protected async show(month: string): Promise<void> {
    this.month.set(month);
    this.budgets.set(await this.repository.listStatus(month));
    this.loaded.set(true);
  }
}
