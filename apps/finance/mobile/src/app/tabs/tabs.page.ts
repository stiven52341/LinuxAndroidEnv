import { Component } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';

/** Main navigation of the app. */
@Component({
  selector: 'app-tabs',
  imports: [IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs],
  templateUrl: 'tabs.page.html',
})
export class TabsPage {
  protected readonly tabs = [
    { path: 'transactions', label: 'Activity', icon: 'swap-vertical' },
    { path: 'summary', label: 'Summary', icon: 'bar-chart' },
    { path: 'budgets', label: 'Budgets', icon: 'speedometer' },
    { path: 'accounts', label: 'Accounts', icon: 'wallet' },
    { path: 'more', label: 'More', icon: 'ellipsis-horizontal' },
  ];
}
