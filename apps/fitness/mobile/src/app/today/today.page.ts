import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  ActionSheetController,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonRouterLink,
  IonTitle,
  IonToolbar,
  NavController,
  ViewWillEnter,
} from '@ionic/angular';

import { ProfileRepository } from '../profile/profile.repository';
import { Routine } from '../routines/routine';
import { RoutineRepository } from '../routines/routine.repository';
import { startOfWeek, today, weekdayOf } from '../shared/dates';
import { formatDuration } from '../shared/duration';
import { Timer, startTimer } from '../timer/timer';
import { TimerRepository } from '../timer/timer.repository';
import { DistanceTracker } from '../tracking/distance-tracker.service';
import { isWeighInDue } from '../weigh-ins/weigh-in-schedule';
import { WeighInRepository } from '../weigh-ins/weigh-in.repository';
import { WORKOUT_TYPES, Workout, WorkoutType, formatDistance, totalsOf } from '../workouts/workout';
import { WorkoutRepository } from '../workouts/workout.repository';

/** Routine of the day, and whether it was already done. */
interface PlannedRoutine {
  routine: Routine;
  done: boolean;
}

/** What to do today, and what was done this week. */
@Component({
  selector: 'app-today',
  imports: [
    IonContent,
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
  templateUrl: 'today.page.html',
  styleUrl: 'today.page.scss',
  host: { '(document:visibilitychange)': 'loadWhenVisible()' },
})
export class TodayPage implements ViewWillEnter {
  private readonly profiles = inject(ProfileRepository);
  private readonly weighIns = inject(WeighInRepository);
  private readonly routines = inject(RoutineRepository);
  private readonly workouts = inject(WorkoutRepository);
  private readonly timers = inject(TimerRepository);
  private readonly distance = inject(DistanceTracker);
  private readonly navigation = inject(NavController);
  private readonly actionSheets = inject(ActionSheetController);

  private readonly date = signal(today());
  private readonly allRoutines = signal<Routine[]>([]);
  private readonly week = signal<Workout[]>([]);

  protected readonly loaded = signal(false);
  protected readonly timer = signal<Timer | undefined>(undefined);
  protected readonly weighInDue = signal(false);
  protected readonly planned = computed<PlannedRoutine[]>(() =>
    this.allRoutines()
      .filter(({ weekdays }) => weekdays.includes(weekdayOf(this.date())))
      .map((routine) => ({ routine, done: this.isDone(routine) })),
  );
  protected readonly totals = computed(() => totalsOf(this.week()));
  protected readonly types = WORKOUT_TYPES;
  protected readonly formatDuration = formatDuration;
  protected readonly formatDistance = formatDistance;

  async ionViewWillEnter(): Promise<void> {
    await this.load();
  }

  /** The app can stay in the background for days, so opening the page is not the only moment. */
  protected async loadWhenVisible(): Promise<void> {
    if (document.visibilityState === 'visible') {
      await this.load();
    }
  }

  protected async start(type: WorkoutType, routineId: string | null = null): Promise<void> {
    await this.distance.reset();
    await this.timers.save(startTimer(type, routineId, new Date()));
    await this.navigation.navigateForward('/timer');
  }

  protected async startPlanned({ routine, done }: PlannedRoutine): Promise<void> {
    if (!done) {
      await this.start('gym', routine.id);
    }
  }

  /** Starts a workout, after asking for the routine if there are some to choose. */
  protected async choose(type: WorkoutType): Promise<void> {
    if (type !== 'gym' || this.allRoutines().length === 0) {
      return this.start(type);
    }
    const sheet = await this.actionSheets.create({
      header: 'Choose a routine',
      buttons: [
        ...this.allRoutines().map(({ id, name }) => ({ text: name, data: { routineId: id } })),
        { text: 'Without a routine', data: { routineId: null } },
        { text: 'Cancel', role: 'cancel' },
      ],
    });
    await sheet.present();
    const { data } = await sheet.onDidDismiss<{ routineId: string | null }>();
    if (data) {
      await this.start(type, data.routineId);
    }
  }

  private async load(): Promise<void> {
    const profile = await this.profiles.find();
    if (!profile) {
      return;
    }
    const date = today();
    const last = await this.weighIns.findLast();
    this.date.set(date);
    this.weighInDue.set(!last || isWeighInDue(last.date, profile.weighInFrequency, date));
    this.allRoutines.set(await this.routines.list());
    this.week.set(await this.workouts.list(startOfWeek(date), date));
    this.timer.set(await this.timers.find());
    this.loaded.set(true);
  }

  private isDone({ id }: Routine): boolean {
    return this.week().some(({ routineId, date }) => routineId === id && date === this.date());
  }
}
