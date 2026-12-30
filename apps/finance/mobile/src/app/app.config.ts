import { ApplicationConfig, inject, provideAppInitializer } from '@angular/core';
import {
  PreloadAllModules,
  RouteReuseStrategy,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
} from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';

import { routes } from './app.routes';
import { Database } from './database/database';
import { SqliteDatabase } from './database/sqlite-database';
import { registerIcons } from './icons';
import { PaymentReminders } from './payments/payment-reminders.service';
import { RecurringTransactionRepository } from './recurring/recurring-transaction.repository';
import { today } from './shared/dates';

/** Services of the app and what it does before showing the first page. */
export const appConfig: ApplicationConfig = {
  providers: [
    provideIonicAngular({ mode: 'md' }),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: Database, useExisting: SqliteDatabase },
    provideAppInitializer(async () => {
      registerIcons();
      const database = inject(SqliteDatabase);
      const recurring = inject(RecurringTransactionRepository);
      const reminders = inject(PaymentReminders);
      await database.open();
      await recurring.createDue(today());
      await reminders.refresh();
    }),
  ],
};
