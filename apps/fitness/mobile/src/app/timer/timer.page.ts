import { Component, computed, inject, signal } from '@angular/core';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonCheckbox,
  IonContent,
  IonFooter,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToolbar,
  NavController,
  ViewWillEnter,
  ViewWillLeave,
} from '@ionic/angular';

import { describeExercise } from '../exercises/exercise';
import { ProfileRepository } from '../profile/profile.repository';
import { Routine } from '../routines/routine';
import { RoutineRepository } from '../routines/routine.repository';
import { ConfirmService } from '../shared/confirm.service';
import { formatClock } from '../shared/duration';
import { WeightUnit } from '../shared/weight';
import { WORKOUT_TYPES } from '../workouts/workout';
import { Timer, elapsedSeconds, pauseTimer, resumeTimer, toggleExercise } from './timer';
import { TimerRepository } from './timer.repository';

const HOME_URL = '/tabs/today';
const TICK_MILLISECONDS = 1000;

/** Workout in progress: its time and the exercises of its routine. */
@Component({
  selector: 'app-timer',
  imports: [
    IonBackButton,
    IonButton,
    IonButtons,
    IonCheckbox,
    IonContent,
    IonFooter,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: 'timer.page.html',
  styleUrl: 'timer.page.scss',
})
export class TimerPage implements ViewWillEnter, ViewWillLeave {
  private readonly timers = inject(TimerRepository);
  private readonly routines = inject(RoutineRepository);
  private readonly profiles = inject(ProfileRepository);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  private readonly now = signal(new Date());
  private readonly unit = signal<WeightUnit>('kg');
  private ticking?: ReturnType<typeof setInterval>;

  protected readonly timer = signal<Timer | undefined>(undefined);
  protected readonly routine = signal<Routine | undefined>(undefined);
  protected readonly title = computed(
    () =>
      this.routine()?.name ??
      WORKOUT_TYPES.find(({ type }) => type === this.timer()?.type)?.label ??
      '',
  );
  protected readonly clock = computed(() => {
    const timer = this.timer();
    return timer ? formatClock(elapsedSeconds(timer, this.now())) : '';
  });
  protected readonly exercises = computed(() =>
    (this.routine()?.exercises ?? []).map((exercise) => ({
      id: exercise.id,
      name: exercise.name,
      work: describeExercise(exercise, this.unit()),
      done: this.timer()?.doneExercises.includes(exercise.id) ?? false,
    })),
  );

  async ionViewWillEnter(): Promise<void> {
    const timer = await this.timers.find();
    if (!timer) {
      await this.navigation.navigateRoot(HOME_URL);
      return;
    }
    this.unit.set((await this.profiles.get()).weightUnit);
    this.routine.set(
      timer.routineId === null ? undefined : await this.routines.find(timer.routineId),
    );
    this.now.set(new Date());
    this.timer.set(timer);
    this.stopTicking();
    this.ticking = setInterval(() => this.now.set(new Date()), TICK_MILLISECONDS);
  }

  ionViewWillLeave(): void {
    this.stopTicking();
  }

  protected pause(): Promise<void> {
    return this.change((timer, now) => pauseTimer(timer, now));
  }

  protected resume(): Promise<void> {
    return this.change((timer, now) => resumeTimer(timer, now));
  }

  protected toggle(exerciseId: string): Promise<void> {
    return this.change((timer) => toggleExercise(timer, exerciseId));
  }

  /** Stops the time and opens the form, where the workout is completed and saved. */
  protected async finish(): Promise<void> {
    await this.pause();
    await this.navigation.navigateForward('/workouts/new?fromTimer=true');
  }

  protected async discard(): Promise<void> {
    if (await this.confirm.confirm('Discard this workout?', 'Its time is lost.', 'Discard')) {
      await this.timers.delete();
      await this.navigation.navigateBack(HOME_URL);
    }
  }

  private async change(update: (timer: Timer, now: Date) => Timer): Promise<void> {
    const timer = this.timer();
    if (timer) {
      const now = new Date();
      const updated = update(timer, now);
      this.now.set(now);
      this.timer.set(updated);
      await this.timers.save(updated);
    }
  }

  private stopTicking(): void {
    clearInterval(this.ticking);
  }
}
