import { Component, inject, signal } from '@angular/core';
import { PercentPipe } from '@angular/common';
import { IonicModule, ViewWillEnter } from '@ionic/angular/lazy';

import { monthOf, today } from '../shared/dates';
import { proportion, subtractAmounts } from '../shared/money';
import { MoneyPipe } from '../shared/money.pipe';
import { MonthPickerComponent } from '../shared/month-picker.component';
import { MonthlySummary, SummaryRepository } from './summary.repository';

/** Totals of a month and chart of the expenses by category, for each currency. */
@Component({
  selector: 'app-summary',
  imports: [IonicModule, MoneyPipe, MonthPickerComponent, PercentPipe],
  templateUrl: 'summary.page.html',
  styleUrl: 'summary.page.scss',
})
export class SummaryPage implements ViewWillEnter {
  private readonly repository = inject(SummaryRepository);

  protected readonly month = signal(monthOf(today()));
  protected readonly summaries = signal<MonthlySummary[]>([]);
  protected readonly subtract = subtractAmounts;
  protected readonly proportion = proportion;
  protected readonly loaded = signal(false);

  ionViewWillEnter(): Promise<void> {
    return this.show(this.month());
  }

  protected async show(month: string): Promise<void> {
    this.month.set(month);
    this.summaries.set(await this.repository.summarize(month));
    this.loaded.set(true);
  }
}
