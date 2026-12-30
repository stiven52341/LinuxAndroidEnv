import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonInput,
  IonItem,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import { ConfirmService } from '../shared/confirm.service';
import { today } from '../shared/dates';
import { requireText, toFormError } from '../shared/form-error';
import { toSchedule } from '../shared/schedule';
import { Payment } from './payment';
import { PaymentReminders } from './payment-reminders.service';
import { PaymentRepository } from './payment.repository';

const LIST_URL = '/payments';
const DEFAULT_REMIND_DAYS_BEFORE = 3;

/** Form to create, edit or delete a payment. */
@Component({
  selector: 'app-payment-form',
  imports: [
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonFooter,
    IonHeader,
    IonInput,
    IonItem,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToggle,
    IonToolbar,
  ],
  templateUrl: 'payment-form.page.html',
})
export class PaymentFormPage implements OnInit {
  private readonly repository = inject(PaymentRepository);
  private readonly reminders = inject(PaymentReminders);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the payment to edit, from the route. Not present when creating one. */
  readonly id = input<string>();

  protected readonly name = signal('');
  protected readonly days = signal<'one' | 'several'>('one');
  protected readonly startDate = signal(today());
  protected readonly endDate = signal('');
  protected readonly repeatsMonthly = signal(true);
  protected readonly remindDaysBefore = signal(DEFAULT_REMIND_DAYS_BEFORE);
  protected readonly error = signal('');
  protected readonly reminderOptions = [
    { days: 0, label: 'Only on the day' },
    { days: 1, label: '1 day before' },
    { days: 2, label: '2 days before' },
    { days: 3, label: '3 days before' },
    { days: 5, label: '5 days before' },
    { days: 7, label: '7 days before' },
  ];

  async ngOnInit(): Promise<void> {
    const id = this.id();
    const payment = id ? await this.repository.find(id) : undefined;
    if (payment) {
      const isOneDay = payment.startDate === payment.endDate;
      this.name.set(payment.name);
      this.days.set(isOneDay ? 'one' : 'several');
      this.startDate.set(payment.startDate);
      this.endDate.set(isOneDay ? '' : payment.endDate);
      this.repeatsMonthly.set(payment.repeatsMonthly);
      this.remindDaysBefore.set(payment.remindDaysBefore);
    }
  }

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      await this.repository.save(this.toPayment());
      await this.reminders.allow();
      await this.navigation.navigateBack(LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }

  protected async delete(id: string): Promise<void> {
    if (
      await this.confirm.confirmDeletion(
        'Delete this payment?',
        'Its reminders stop. The transactions already recorded are kept.',
      )
    ) {
      await this.repository.delete(id);
      await this.reminders.refresh();
      await this.navigation.navigateBack(LIST_URL);
    }
  }

  private toPayment(): Omit<Payment, 'paidMonths'> {
    const name = requireText(this.name(), 'Enter what you have to pay');
    const start = requireText(this.startDate(), 'Choose the day');
    const end = this.days() === 'one' ? start : this.endDate();
    return {
      id: this.id() ?? crypto.randomUUID(),
      name,
      ...toSchedule(start, end, this.repeatsMonthly()),
      remindDaysBefore: this.remindDaysBefore(),
    };
  }
}
