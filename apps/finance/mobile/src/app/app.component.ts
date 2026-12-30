import { Component, OnInit, inject } from '@angular/core';
import { NavController } from '@ionic/angular/lazy';

import { AppShortcuts } from './app-shortcuts.service';
import { PaymentReminders } from './payments/payment-reminders.service';
import { RecurringTransactionRepository } from './recurring/recurring-transaction.repository';
import { today } from './shared/dates';

/** Root of the app. */
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
  host: { '(document:visibilitychange)': 'updateWhenVisible()' },
})
export class AppComponent implements OnInit {
  private readonly recurring = inject(RecurringTransactionRepository);
  private readonly reminders = inject(PaymentReminders);
  private readonly shortcuts = inject(AppShortcuts);
  private readonly navigation = inject(NavController);

  async ngOnInit(): Promise<void> {
    await this.reminders.onTap(() => void this.navigation.navigateForward('/payments'));
    await this.shortcuts.onOpen((url) => void this.navigation.navigateForward(url));
  }

  /** The app can stay in the background for days, so opening it is not the only check. */
  protected async updateWhenVisible(): Promise<void> {
    if (document.visibilityState === 'visible') {
      await this.recurring.createDue(today());
      await this.reminders.refresh();
    }
  }
}
