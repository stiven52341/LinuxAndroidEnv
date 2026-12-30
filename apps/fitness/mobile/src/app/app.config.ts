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
import { WeighInReminder } from './weigh-ins/weigh-in-reminder.service';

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
      const reminder = inject(WeighInReminder);
      await database.open();
      await reminder.refresh();
    }),
  ],
};
