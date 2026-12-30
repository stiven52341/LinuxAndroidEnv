import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonRouterLink,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { Routine, describeWeekdays } from './routine';
import { RoutineRepository } from './routine.repository';

/** Routines of the user. */
@Component({
  selector: 'app-routines',
  imports: [
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonRouterLink,
    IonTitle,
    IonToolbar,
    RouterLink,
  ],
  templateUrl: 'routines.page.html',
})
export class RoutinesPage implements ViewWillEnter {
  private readonly repository = inject(RoutineRepository);

  protected readonly routines = signal<Routine[]>([]);
  protected readonly loaded = signal(false);
  protected readonly describeWeekdays = describeWeekdays;

  async ionViewWillEnter(): Promise<void> {
    this.routines.set(await this.repository.list());
    this.loaded.set(true);
  }

  protected exerciseNames({ exercises }: Routine): string {
    return exercises.map(({ name }) => name).join(', ');
  }
}
