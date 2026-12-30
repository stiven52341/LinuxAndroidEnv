import { Injectable, InjectionToken, inject } from '@angular/core';
import { LocalNotifications } from '@capacitor/local-notifications';

import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';
import { ProfileRepository } from '../profile/profile.repository';
import { nextWeighIns } from './weigh-in-schedule';
import { WeighInRepository } from './weigh-in.repository';

const CHANNEL = { id: 'weigh-ins', name: 'Weigh-in reminders' };
const REMINDER_HOUR = 9;
/** Reminders keep arriving this many times if the app is not opened. */
const REMINDERS_AHEAD = 12;

/** Access to the notifications plugin. */
export const LOCAL_NOTIFICATIONS = new InjectionToken<typeof LocalNotifications>(
  'LOCAL_NOTIFICATIONS',
  { providedIn: 'root', factory: () => LocalNotifications },
);

/** Schedules on the device the notifications to be weighed again. They work without connection. */
@Injectable({ providedIn: 'root' })
export class WeighInReminder {
  private readonly notifications = inject(LOCAL_NOTIFICATIONS);
  private readonly isNativePlatform = inject(IS_NATIVE_PLATFORM);
  private readonly profiles = inject(ProfileRepository);
  private readonly weighIns = inject(WeighInRepository);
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
        await this.reschedule();
      }
    });
  }

  /** Replaces the scheduled notifications with the ones that follow the last weigh-in. */
  refresh(): Promise<void> {
    return this.enqueue(async () => {
      if (this.isNativePlatform) {
        await this.reschedule();
      }
    });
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
    if (!(await this.isAllowed())) {
      return;
    }
    const notifications = (await this.upcomingDays())
      .map(toNotification)
      .filter(({ schedule }) => schedule.at > new Date());
    await this.notifications.createChannel(CHANNEL);
    await this.notifications.cancelAll();
    if (notifications.length > 0) {
      await this.notifications.schedule({ notifications });
    }
  }

  private async upcomingDays(): Promise<string[]> {
    const profile = await this.profiles.find();
    const last = await this.weighIns.findLast();
    return profile && last
      ? nextWeighIns(last.date, profile.weighInFrequency, REMINDERS_AHEAD)
      : [];
  }
}

function toNotification(date: string, index: number) {
  const [year, month, day] = date.split('-').map(Number);
  return {
    id: index + 1,
    title: 'Time to weigh yourself',
    // It can appear on the lock screen, so it never shows a weight.
    body: 'Add your weight to see your progress',
    channelId: CHANNEL.id,
    // An exact time needs a special permission, and some minutes make no difference here.
    isExactNotification: false,
    schedule: { at: new Date(year, month - 1, day, REMINDER_HOUR), allowWhileIdle: true },
  };
}
