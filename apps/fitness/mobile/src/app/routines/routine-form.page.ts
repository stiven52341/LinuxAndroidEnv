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
  IonList,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import {
  ExerciseDraft,
  newExerciseDraft,
  toExercise,
  toExerciseDraft,
} from '../exercises/exercise';
import { ExerciseFieldsComponent } from '../exercises/exercise-fields.component';
import { ProfileRepository } from '../profile/profile.repository';
import { ConfirmService } from '../shared/confirm.service';
import { InvalidInputError, requireText, toFormError } from '../shared/form-error';
import { WeightUnit } from '../shared/weight';
import { Routine, namedWeekdays } from './routine';
import { RoutineRepository } from './routine.repository';

const LIST_URL = '/tabs/routines';

/** Form to create, edit or delete a routine. */
@Component({
  selector: 'app-routine-form',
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
    IonList,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: 'routine-form.page.html',
  styleUrl: 'routine-form.page.scss',
})
export class RoutineFormPage implements OnInit {
  private readonly repository = inject(RoutineRepository);
  private readonly profiles = inject(ProfileRepository);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the routine to edit, from the route. Not present when creating one. */
  readonly id = input<string>();

  protected readonly unit = signal<WeightUnit>('kg');
  protected readonly name = signal('');
  protected readonly weekdays = signal<number[]>([]);
  protected readonly exercises = signal<ExerciseDraft[]>([newExerciseDraft()]);
  protected readonly error = signal('');
  protected readonly days = this.weekdayButtons();

  async ngOnInit(): Promise<void> {
    this.unit.set((await this.profiles.get()).weightUnit);
    const id = this.id();
    const routine = id ? await this.repository.find(id) : undefined;
    if (routine) {
      this.name.set(routine.name);
      this.weekdays.set(routine.weekdays);
      this.exercises.set(routine.exercises.map((item) => toExerciseDraft(item, this.unit())));
    }
  }

  protected toggle(weekday: number): void {
    this.weekdays.update((weekdays) =>
      weekdays.includes(weekday)
        ? weekdays.filter((day) => day !== weekday)
        : [...weekdays, weekday],
    );
  }

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      await this.repository.save(this.read());
      await this.navigation.navigateBack(LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }

  protected async delete(id: string): Promise<void> {
    if (
      await this.confirm.confirmDeletion(
        'Delete this routine?',
        'The workouts already done with it are kept.',
      )
    ) {
      await this.repository.delete(id);
      await this.navigation.navigateBack(LIST_URL);
    }
  }

  private read(): Routine {
    const name = requireText(this.name(), 'Enter the name of the routine');
    if (this.exercises().length === 0) {
      throw new InvalidInputError('Add at least one exercise');
    }
    return {
      id: this.id() ?? crypto.randomUUID(),
      name,
      weekdays: this.weekdays(),
      exercises: this.exercises().map((draft) => toExercise(draft, this.unit())),
    };
  }

  private weekdayButtons(): { weekday: number; short: string; long: string }[] {
    const long = namedWeekdays('long');
    return namedWeekdays('short').map(({ weekday, name }, index) => ({
      weekday,
      short: name,
      long: long[index].name,
    }));
  }
}
