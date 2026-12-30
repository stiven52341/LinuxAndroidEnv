import { Injectable, InjectionToken, inject } from '@angular/core';
import { LocalNotificationSchema, LocalNotifications } from '@capacitor/local-notifications';

import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';
import { today } from '../shared/dates';
import { Reminder, remindersOf } from './payment';
import { PaymentRepository } from './payment.repository';

const CHANNEL = { id: 'payments', name: 'Payment reminders' };
const REMINDER_HOUR = 9;
/** Reminders keep arriving for this long if the app is not opened. */
const MONTHS_AHEAD = 12;
/** Android rejects the alarms of an app that has more than 500. */
const MAX_REMINDERS = 400;
const HASH_FACTOR = 31;

/** Access to the notifications plugin. */
export const LOCAL_NOTIFICATIONS = new InjectionToken<typeof LocalNotifications>(
  'LOCAL_NOTIFICATIONS',
  { providedIn: 'root', factory: () => LocalNotifications },
);

/** Schedules on the device the notifications of the payments. They work without connection. */
@Injectable({ providedIn: 'root' })
export class PaymentReminders {
  private readonly notifications = inject(LOCAL_NOTIFICATIONS);
  private readonly isNativePlatform = inject(IS_NATIVE_PLATFORM);
  private readonly payments = inject(PaymentRepository);
  private lastChange = Promise.resolve();

  /** Tells whether the user allows the notifications. A browser has none to allow. */
  async isAllowed(): Promise<boolean> {
    return (
      !this.isNativePlatform || (await this.notifications.checkPermissions()).display === 'granted'
    );
  }

  /** Asks the user to allow the notifications, unless they already answered, and schedules them. */
  allow(): Promise<void> {
    return this.enqueue(async () => {
      if (this.isNativePlatform) {
        await this.notifications.requestPermissions();
      }
      await this.reschedule();
    });
  }

  /** Replaces the scheduled notifications with the ones of the current payments. */
  refresh(): Promise<void> {
    return this.enqueue(() => this.reschedule());
  }

  /** Runs an action when the user taps a notification, even if that opened the app. */
  async onTap(action: () => void): Promise<void> {
    if (this.isNativePlatform) {
      await this.notifications.addListener('localNotificationActionPerformed', action);
    }
  }

  /**
   * Runs one change at a time: two at once could schedule reminders that the other one cancelled. A
   * failure is only logged, because the rest of the app works without notifications.
   */
  private enqueue(change: () => Promise<void>): Promise<void> {
    this.lastChange = this.lastChange.then(change).catch((error: unknown) => console.error(error));
    return this.lastChange;
  }

  private async reschedule(): Promise<void> {
    if (!this.isNativePlatform || !(await this.isAllowed())) {
      return;
    }
    const notifications = (await this.payments.list())
      .flatMap((payment) => remindersOf(payment, today(), MONTHS_AHEAD))
      .sort((first, second) => first.date.localeCompare(second.date))
      .slice(0, MAX_REMINDERS)
      .map(toNotification)
      .filter(({ schedule }) => schedule.at > new Date());
    await this.notifications.createChannel(CHANNEL);
    await this.notifications.cancelAll();
    if (notifications.length > 0) {
      await this.notifications.schedule({ notifications });
    }
  }
}

function toNotification({ key, date, title, body }: Reminder) {
  const [year, month, day] = date.split('-').map(Number);
  return {
    id: toNotificationId(key),
    title,
    body,
    channelId: CHANNEL.id,
    // An exact time needs a special permission, and some minutes make no difference here.
    isExactNotification: false,
    schedule: { at: new Date(year, month - 1, day, REMINDER_HOUR), allowWhileIdle: true },
  } satisfies LocalNotificationSchema;
}

/** Android identifies notifications with a 32-bit integer. */
function toNotificationId(key: string): number {
  return Array.from(key).reduce(
    (hash, character) => (Math.imul(hash, HASH_FACTOR) + character.charCodeAt(0)) | 0,
    0,
  );
}
