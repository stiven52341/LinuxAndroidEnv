import { NgModule, inject, provideAppInitializer } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';

import { IonicModule, IonicRouteStrategy } from '@ionic/angular/lazy';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
import { Database } from './database/database';
import { SqliteDatabase } from './database/sqlite-database';
import { RecurringTransactionRepository } from './recurring/recurring-transaction.repository';
import { today } from './shared/dates';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, IonicModule.forRoot({ mode: 'md' }), AppRoutingModule],
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    { provide: Database, useExisting: SqliteDatabase },
    provideAppInitializer(async () => {
      const database = inject(SqliteDatabase);
      const recurring = inject(RecurringTransactionRepository);
      await database.open();
      await recurring.createDue(today());
    }),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
