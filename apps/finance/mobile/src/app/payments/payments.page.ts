import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonRouterLink,
  IonRouterLinkWithHref,
  IonText,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { ConfirmService } from '../shared/confirm.service';
import { formatDateRange, today } from '../shared/dates';
import { DuePayment, Payment, describeDue, toAgenda } from './payment';
import { PaymentReminders } from './payment-reminders.service';
import { PaymentRepository } from './payment.repository';

/** Payments that are late, the next ones and the last ones made. */
@Component({
  selector: 'app-payments',
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonRouterLink,
    IonRouterLinkWithHref,
    IonText,
    IonTitle,
    IonToolbar,
    RouterLink,
  ],
  templateUrl: 'payments.page.html',
  styleUrl: 'payments.page.scss',
  host: { '(document:visibilitychange)': 'show()' },
})
export class PaymentsPage implements ViewWillEnter {
  private readonly repository = inject(PaymentRepository);
  private readonly reminders = inject(PaymentReminders);
  private readonly confirm = inject(ConfirmService);

  protected readonly payments = signal<Payment[]>([]);
  protected readonly date = signal(today());
  protected readonly agenda = computed(() => toAgenda(this.payments(), this.date()));
  protected readonly pending = computed(() =>
    [
      { title: 'Overdue', isOverdue: true, items: this.agenda().overdue },
      { title: 'Upcoming', isOverdue: false, items: this.agenda().upcoming },
    ].filter(({ items }) => items.length > 0),
  );
  protected readonly remindersAllowed = signal(true);
  protected readonly loaded = signal(false);

  ionViewWillEnter(): Promise<void> {
    return this.show();
  }

  /** Also runs when the app returns, because the day or the permission may have changed. */
  protected async show(): Promise<void> {
    this.date.set(today());
    this.payments.set(await this.repository.list());
    this.remindersAllowed.set(await this.reminders.isAllowed());
    this.loaded.set(true);
  }

  protected describe(due: DuePayment): string {
    return describeDue(due, this.date());
  }

  protected daysOf({ interval }: DuePayment): string {
    return formatDateRange(interval.start, interval.end);
  }

  protected async markUnpaid({ payment, month }: DuePayment): Promise<void> {
    const mustConfirm = await this.repository.hasTransaction(payment.id, month);
    if (
      mustConfirm &&
      !(await this.confirm.confirmDeletion('Undo this payment?', 'Its transaction is deleted too.'))
    ) {
      return;
    }
    await this.repository.markUnpaid(payment.id, month);
    await this.show();
    await this.reminders.refresh();
  }

  protected async allowReminders(): Promise<void> {
    await this.reminders.allow();
    await this.show();
  }
}
