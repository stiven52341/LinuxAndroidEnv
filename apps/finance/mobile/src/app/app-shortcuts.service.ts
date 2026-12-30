import { Injectable, InjectionToken, inject } from '@angular/core';
import { App } from '@capacitor/app';

import { IS_NATIVE_PLATFORM } from './database/sqlite-database';

/**
 * Page of each shortcut of the app icon, by the data of its intent in `shortcuts.xml`. Other apps
 * can send any data, so anything that is not listed is ignored.
 */
const PAGES = new Map([
  ['finance-shortcut:expense', '/transactions/new?newType=expense'],
  ['finance-shortcut:income', '/transactions/new?newType=income'],
  ['finance-shortcut:transfer', '/transactions/new?newType=transfer'],
  ['finance-shortcut:payment', '/payments'],
]);

/** Access to the plugin that tells how the app was opened. */
export const APP_PLUGIN = new InjectionToken<Pick<typeof App, 'addListener'>>('APP_PLUGIN', {
  providedIn: 'root',
  factory: () => App,
});

/** Actions offered by the device when the user long presses the app icon. */
@Injectable({ providedIn: 'root' })
export class AppShortcuts {
  private readonly app = inject(APP_PLUGIN);
  private readonly isNativePlatform = inject(IS_NATIVE_PLATFORM);

  /** Runs an action with the page of the shortcut that the user chooses. */
  async onOpen(action: (page: string) => void): Promise<void> {
    if (!this.isNativePlatform) {
      return;
    }
    await this.app.addListener('appUrlOpen', ({ url }) => {
      const page = PAGES.get(url);
      if (page) {
        action(page);
      }
    });
  }
}
