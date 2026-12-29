import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular/lazy';

/** Main navigation of the app. */
@Component({
  selector: 'app-tabs',
  imports: [IonicModule],
  templateUrl: 'tabs.page.html',
})
export class TabsPage {
  protected readonly tabs = [
    { path: 'transactions', label: 'Transactions', icon: 'swap-vertical' },
    { path: 'summary', label: 'Summary', icon: 'bar-chart' },
    { path: 'budgets', label: 'Budgets', icon: 'speedometer' },
    { path: 'accounts', label: 'Accounts', icon: 'wallet' },
    { path: 'more', label: 'More', icon: 'ellipsis-horizontal' },
  ];
}
