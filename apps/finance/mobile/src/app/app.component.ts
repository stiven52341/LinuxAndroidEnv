import { Component, inject } from '@angular/core';

import { RecurringTransactionRepository } from './recurring/recurring-transaction.repository';
import { today } from './shared/dates';

/** Root of the app. */
@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
  host: { '(document:visibilitychange)': 'createDueWhenVisible()' },
})
export class AppComponent {
  private readonly recurring = inject(RecurringTransactionRepository);

  /** The app can stay in the background for days, so opening it is not the only check. */
  protected async createDueWhenVisible(): Promise<void> {
    if (document.visibilityState === 'visible') {
      await this.recurring.createDue(today());
    }
  }
}
