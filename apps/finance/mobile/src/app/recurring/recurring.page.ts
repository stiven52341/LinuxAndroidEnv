import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { IonicModule, ViewWillEnter } from '@ionic/angular/lazy';

import { ConfirmService } from '../shared/confirm.service';
import { Frequency, occurrenceDate } from '../shared/dates';
import { MoneyPipe } from '../shared/money.pipe';
import { RecurringListItem } from './recurring-transaction';
import { RecurringTransactionRepository } from './recurring-transaction.repository';

/** Recurring transactions and when each one happens next. */
@Component({
  selector: 'app-recurring',
  imports: [DatePipe, IonicModule, MoneyPipe],
  templateUrl: 'recurring.page.html',
})
export class RecurringPage implements ViewWillEnter {
  private readonly repository = inject(RecurringTransactionRepository);
  private readonly confirm = inject(ConfirmService);

  protected readonly items = signal<RecurringListItem[]>([]);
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

  protected nextDate(item: RecurringListItem): string {
    return occurrenceDate(item.startDate, item.frequency, item.createdOccurrences);
  }

  protected async delete(item: RecurringListItem): Promise<void> {
    const confirmed = await this.confirm.confirmDeletion(
      'Stop repeating this transaction?',
      'The transactions already created are kept.',
    );
    if (confirmed) {
      await this.repository.delete(item.id);
      this.items.set(await this.repository.list());
    }
  }
}
