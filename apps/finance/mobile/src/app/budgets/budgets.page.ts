import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule, ViewWillEnter } from '@ionic/angular/lazy';

import { formatDateRange, monthOf, today } from '../shared/dates';
import { proportion, subtractAmounts } from '../shared/money';
import { MoneyPipe } from '../shared/money.pipe';
import { MonthPickerComponent } from '../shared/month-picker.component';
import { BudgetStatus, groupByInterval, isExceeded } from './budget';
import { BudgetInterval, isWithin } from './budget-interval';
import { BudgetRepository } from './budget.repository';

/** Budgets of a month, grouped by their days and compared with the expenses. */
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
  protected readonly groups = computed(() => groupByInterval(this.budgets()));
  protected readonly loaded = signal(false);
  protected readonly isExceeded = isExceeded;
  protected readonly subtract = subtractAmounts;
  protected readonly proportion = proportion;

  ionViewWillEnter(): Promise<void> {
    return this.show(this.month());
  }

  protected intervalLabel(interval: BudgetInterval): string {
    const days = formatDateRange(interval.start, interval.end);
    return isWithin(today(), interval) ? `${days} · Current` : days;
  }

  protected async show(month: string): Promise<void> {
    this.month.set(month);
    this.budgets.set(await this.repository.listStatus(month));
    this.loaded.set(true);
  }
}
