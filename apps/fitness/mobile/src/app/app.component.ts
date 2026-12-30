import { Component, OnInit, inject } from '@angular/core';
import { IonApp, IonRouterOutlet, NavController } from '@ionic/angular';

import { WeighInReminder } from './weigh-ins/weigh-in-reminder.service';

/** Root of the app. */
@Component({
  selector: 'app-root',
  imports: [IonApp, IonRouterOutlet],
  templateUrl: 'app.component.html',
})
export class AppComponent implements OnInit {
  private readonly reminder = inject(WeighInReminder);
  private readonly navigation = inject(NavController);

  async ngOnInit(): Promise<void> {
    await this.reminder.onTap(() => void this.navigation.navigateForward('/weigh-ins/new'));
  }
}
