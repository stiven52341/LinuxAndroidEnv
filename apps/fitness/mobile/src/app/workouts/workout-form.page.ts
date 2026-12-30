import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import { Exercise, ExerciseDraft, toExercise, toExerciseDraft } from '../exercises/exercise';
import { ExerciseFieldsComponent } from '../exercises/exercise-fields.component';
import { ProfileRepository } from '../profile/profile.repository';
import { Routine } from '../routines/routine';
import { RoutineRepository } from '../routines/routine.repository';
import { ConfirmService } from '../shared/confirm.service';
import { today } from '../shared/dates';
import { DurationText, toDurationText } from '../shared/duration';
import { toFormError } from '../shared/form-error';
import { WeightUnit } from '../shared/weight';
import { elapsedSeconds } from '../timer/timer';
import { TimerRepository } from '../timer/timer.repository';
import { DistanceTracker } from '../tracking/distance-tracker.service';
import {
  WORKOUT_TYPES,
  Workout,
  WorkoutType,
  hasMeasuredDistance,
  toDistanceText,
  toWorkout,
} from './workout';
import { WorkoutRepository } from './workout.repository';

const LIST_URL = '/tabs/workouts';
/** The GPS is not more precise, and the field accepts two decimals of a kilometer. */
const MEASURED_PRECISION = 10;

/** Form to add, edit or delete a workout, or to complete the one that was timed. */
@Component({
  selector: 'app-workout-form',
  imports: [
    ExerciseFieldsComponent,
    FormsModule,
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonFooter,
    IonHeader,
    IonInput,
    IonItem,
    IonLabel,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: 'workout-form.page.html',
  styleUrl: 'workout-form.page.scss',
})
export class WorkoutFormPage implements OnInit {
  private readonly repository = inject(WorkoutRepository);
  private readonly routineRepository = inject(RoutineRepository);
  private readonly timers = inject(TimerRepository);
  private readonly tracker = inject(DistanceTracker);
  private readonly profiles = inject(ProfileRepository);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the workout to edit, from the route. Not present when creating one. */
  readonly id = input<string>();
  /** Present when the workout in progress has just finished. */
  readonly fromTimer = input<string>();

  protected readonly types = WORKOUT_TYPES;
  protected readonly unit = signal<WeightUnit>('kg');
  protected readonly routines = signal<Routine[]>([]);
  protected readonly type = signal<WorkoutType>('run');
  protected readonly date = signal(today());
  protected readonly durationText = signal<DurationText>({ hours: '', minutes: '', seconds: '' });
  protected readonly distanceText = signal('');
  protected readonly routineId = signal<string | null>(null);
  protected readonly routineName = signal<string | null>(null);
  protected readonly exercises = signal<ExerciseDraft[]>([]);
  protected readonly note = signal('');
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    this.unit.set((await this.profiles.get()).weightUnit);
    this.routines.set(await this.routineRepository.list());
    const id = this.id();
    const workout = id ? await this.repository.find(id) : undefined;
    if (workout) {
      this.fill(workout);
    } else if (this.fromTimer()) {
      await this.fillFromTimer();
    }
  }

  /** Copies the exercises of a routine, so that only what was different has to be typed. */
  protected chooseRoutine(id: string | null): void {
    const routine = this.routines().find((item) => item.id === id);
    this.routineId.set(routine?.id ?? null);
    this.routineName.set(routine?.name ?? null);
    if (routine) {
      this.copyExercises(routine.exercises);
    }
  }

  protected changeDuration(changes: Partial<DurationText>): void {
    this.durationText.update((text) => ({ ...text, ...changes }));
  }

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      const workout = this.read();
      if (this.fromTimer()) {
        await this.repository.saveTimed(workout);
        await this.tracker.reset();
      } else {
        await this.repository.save(workout);
      }
      await this.navigation.navigateBack(LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }

  protected async delete(id: string): Promise<void> {
    if (await this.confirm.confirmDeletion('Delete this workout?')) {
      await this.repository.delete(id);
      await this.navigation.navigateBack(LIST_URL);
    }
  }

  private read(): Workout {
    const type = this.type();
    return toWorkout({
      id: this.id() ?? crypto.randomUUID(),
      type,
      date: this.date(),
      durationText: this.durationText(),
      distanceText: this.distanceText(),
      routineId: this.routineId(),
      routineName: this.routineName(),
      note: this.note(),
      // Hidden fields must not stop the user from saving.
      exercises:
        type === 'gym' ? this.exercises().map((draft) => toExercise(draft, this.unit())) : [],
    });
  }

  private fill(workout: Workout): void {
    this.type.set(workout.type);
    this.date.set(workout.date);
    this.durationText.set(toDurationText(workout.duration));
    this.distanceText.set(toDistanceText(workout.distance));
    this.routineId.set(workout.routineId);
    this.routineName.set(workout.routineName);
    this.exercises.set(workout.exercises.map((item) => toExerciseDraft(item, this.unit())));
    this.note.set(workout.note);
  }

  private async fillFromTimer(): Promise<void> {
    const timer = await this.timers.find();
    if (!timer) {
      return;
    }
    this.type.set(timer.type);
    this.date.set(timer.date);
    this.durationText.set(toDurationText(elapsedSeconds(timer, new Date())));
    if (hasMeasuredDistance(timer.type)) {
      this.distanceText.set(toMeasuredText((await this.tracker.read())?.meters ?? 0));
    }
    const routine = this.routines().find(({ id }) => id === timer.routineId);
    if (routine) {
      this.chooseRoutine(routine.id);
      this.copyExercises(routine.exercises.filter(({ id }) => timer.doneExercises.includes(id)));
    }
  }

  private copyExercises(exercises: Exercise[]): void {
    this.exercises.set(
      exercises.map((item) => ({
        ...toExerciseDraft(item, this.unit()),
        id: crypto.randomUUID(),
      })),
    );
  }
}

function toMeasuredText(meters: number): string {
  const rounded = Math.round(meters / MEASURED_PRECISION) * MEASURED_PRECISION;
  return toDistanceText(rounded || null);
}
