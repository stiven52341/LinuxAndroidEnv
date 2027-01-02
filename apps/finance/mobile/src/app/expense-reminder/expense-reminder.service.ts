import { Injectable, InjectionToken, inject } from '@angular/core';
import { registerPlugin } from '@capacitor/core';

import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';
import { InvalidInputError, requireText } from '../shared/form-error';

/** When to remind the user to add their expenses. Times are `HH:mm`, on the same day. */
export interface ExpenseReminderSettings {
  enabled: boolean;
  start: string;
  end: string;
}

/** Native plugin of this app, in `ExpenseReminderPlugin.java`. */
export interface ExpenseReminderPlugin {
  getSettings(): Promise<ExpenseReminderSettings>;
  /** Saves the settings and schedules the reminders, or stops them. */
  saveSettings(settings: ExpenseReminderSettings): Promise<void>;
}

/** Access to the native plugin. */
export const EXPENSE_REMINDER_PLUGIN = new InjectionToken<ExpenseReminderPlugin>(
  'EXPENSE_REMINDER_PLUGIN',
  { providedIn: 'root', factory: () => registerPlugin<ExpenseReminderPlugin>('ExpenseReminder') },
);

/** Settings of the reminder to add expenses, which the device shows while the app is closed. */
@Injectable({ providedIn: 'root' })
export class ExpenseReminder {
  private readonly plugin = inject(EXPENSE_REMINDER_PLUGIN);
  private readonly isNativePlatform = inject(IS_NATIVE_PLATFORM);

  /** Returns the saved settings. There are none in a browser, which cannot remind. */
  async find(): Promise<ExpenseReminderSettings | undefined> {
    return this.isNativePlatform ? this.plugin.getSettings() : undefined;
  }

  /**
   * Saves the settings and applies them.
   *
   * @throws InvalidInputError if a time is missing or the last one is not after the first one
   */
  async save(settings: ExpenseReminderSettings): Promise<void> {
    const start = requireText(settings.start, 'Choose the first time');
    const end = requireText(settings.end, 'Choose the last time');
    if (end <= start) {
      throw new InvalidInputError('The last time must be after the first one');
    }
    if (this.isNativePlatform) {
      await this.plugin.saveSettings({ enabled: settings.enabled, start, end });
    }
  }
}
