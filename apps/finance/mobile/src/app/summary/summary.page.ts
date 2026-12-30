import { Component, computed, inject, signal } from '@angular/core';
import { PercentPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { PayPeriodRepository } from '../pay-periods/pay-period.repository';
import { today } from '../shared/dates';
import { toFormError } from '../shared/form-error';
import { proportion, subtractAmounts } from '../shared/money';
import { MoneyPipe } from '../shared/money.pipe';
import { Interval, monthIntervalOf, toSchedule } from '../shared/schedule';
import { StepToolbarComponent } from '../shared/step-toolbar.component';
import {
  SummaryMode,
  anchorOf,
  daysAround,
  describeDays,
  isSummaryMode,
  stepDays,
} from './summary-days';
import { CurrencySummary, SummaryRepository } from './summary.repository';

const MODE_KEY = 'summary-mode';

/** Totals of some days and chart of the expenses by category, for each currency. */
@Component({
  selector: 'app-summary',
  imports: [
    FormsModule,
    IonContent,
    IonHeader,
    IonInput,
    IonItem,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonTitle,
    IonToolbar,
    MoneyPipe,
    PercentPipe,
    StepToolbarComponent,
  ],
  templateUrl: 'summary.page.html',
  styleUrl: 'summary.page.scss',
})
export class SummaryPage implements ViewWillEnter {
  private readonly repository = inject(SummaryRepository);
  private readonly payPeriods = inject(PayPeriodRepository);

  protected readonly mode = signal<SummaryMode>('month');
  protected readonly days = signal(monthIntervalOf(today()));
  /** Mode with arrows and the text between them, or nothing if the user types the dates. */
  protected readonly stepped = computed(() => {
    const mode = this.mode();
    return mode === 'dates' ? undefined : { mode, label: describeDays(this.days(), mode) };
  });
  protected readonly summaries = signal<CurrencySummary[]>([]);
  protected readonly error = signal('');
  protected readonly loaded = signal(false);
  protected readonly subtract = subtractAmounts;
  protected readonly proportion = proportion;

  async ionViewWillEnter(): Promise<void> {
    const savedMode = localStorage.getItem(MODE_KEY);
    if (!this.loaded() && isSummaryMode(savedMode)) {
      await this.changeMode(savedMode);
    } else {
      await this.show(this.days());
    }
  }

  /** The mode is remembered, because each person usually plans in the same way. */
  protected async changeMode(mode: SummaryMode): Promise<void> {
    localStorage.setItem(MODE_KEY, mode);
    const date = anchorOf(this.days(), today());
    const days =
      mode === 'dates'
        ? ((await this.payPeriods.findIntervalAt(date)) ?? this.days())
        : daysAround(date, mode);
    this.mode.set(mode);
    await this.show(days);
  }

  protected async move(step: 1 | -1): Promise<void> {
    const mode = this.mode();
    if (mode !== 'dates') {
      await this.show(stepDays(this.days(), mode, step));
    }
  }

  protected async show(days: Interval): Promise<void> {
    this.days.set(days);
    this.error.set('');
    try {
      toSchedule(days.start, days.end, false);
      this.summaries.set(await this.repository.summarize(days));
    } catch (error) {
      this.summaries.set([]);
      this.error.set(toFormError(error));
    }
    this.loaded.set(true);
  }
}
