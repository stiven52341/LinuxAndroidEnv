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
    { path: 'today', label: 'Today', icon: 'today' },
    { path: 'workouts', label: 'Workouts', icon: 'list' },
    { path: 'routines', label: 'Routines', icon: 'barbell' },
    { path: 'progress', label: 'Progress', icon: 'trending-up' },
    { path: 'profile', label: 'Profile', icon: 'person' },
  ];
}
