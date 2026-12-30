import { Component, computed, inject, signal } from '@angular/core';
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

import { formatDate, monthOf, today } from '../shared/dates';
import { MonthPickerComponent } from '../shared/month-picker.component';
import { Workout, describeWorkout, groupByDay, workoutIcon, workoutTitle } from './workout';
import { WorkoutRepository } from './workout.repository';

/** Workouts of a month. */
@Component({
  selector: 'app-workouts',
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
    MonthPickerComponent,
    RouterLink,
  ],
  templateUrl: 'workouts.page.html',
})
export class WorkoutsPage implements ViewWillEnter {
  private readonly repository = inject(WorkoutRepository);
  private readonly workouts = signal<Workout[]>([]);

  protected readonly month = signal(monthOf(today()));
  protected readonly loaded = signal(false);
  protected readonly days = computed(() => groupByDay(this.workouts()));
  protected readonly title = workoutTitle;
  protected readonly icon = workoutIcon;
  protected readonly describe = describeWorkout;

  async ionViewWillEnter(): Promise<void> {
    await this.show(this.month());
  }

  protected dayLabel(date: string): string {
    return date === today() ? 'Today' : formatDate(date);
  }

  protected async show(month: string): Promise<void> {
    this.month.set(month);
    // Days are compared as text, so 31 covers the end of any month.
    this.workouts.set(await this.repository.list(`${month}-01`, `${month}-31`));
    this.loaded.set(true);
  }
}
