import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToggle,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import { PaymentReminders } from '../payments/payment-reminders.service';
import { toFormError } from '../shared/form-error';
import { ExpenseReminder } from './expense-reminder.service';

const MORE_URL = '/tabs/more';
const DEFAULT_START = '08:00';
const DEFAULT_END = '22:00';

/** Form to turn on the reminder to add expenses and choose its hours. */
@Component({
  selector: 'app-expense-reminder',
  imports: [
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonFooter,
    IonHeader,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonTitle,
    IonToggle,
    IonToolbar,
  ],
  templateUrl: 'expense-reminder.page.html',
})
export class ExpenseReminderPage implements OnInit {
  private readonly reminder = inject(ExpenseReminder);
  /** The permission is the same for all the notifications of the app. */
  private readonly notifications = inject(PaymentReminders);
  private readonly navigation = inject(NavController);

  protected readonly enabled = signal(false);
  protected readonly start = signal(DEFAULT_START);
  protected readonly end = signal(DEFAULT_END);
  /** The reminder is on, but the phone does not show it. */
  protected readonly blocked = signal(false);
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    const settings = await this.reminder.find();
    if (settings) {
      this.enabled.set(settings.enabled);
      this.start.set(settings.start);
      this.end.set(settings.end);
      this.blocked.set(settings.enabled && !(await this.notifications.isAllowed()));
    }
  }

  protected async save(): Promise<void> {
    this.error.set('');
    this.blocked.set(false);
    try {
      const enabled = this.enabled();
      await this.reminder.save({ enabled, start: this.start(), end: this.end() });
      if (enabled) {
        await this.notifications.allow();
        this.blocked.set(!(await this.notifications.isAllowed()));
      }
      if (!this.blocked()) {
        await this.navigation.navigateBack(MORE_URL);
      }
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }
}
