import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonIcon, IonInput, IonItem, IonList } from '@ionic/angular';

import { WeightUnit } from '../shared/weight';
import { ExerciseDraft, newExerciseDraft } from './exercise';

/** Part of a form to add, change and remove exercises. */
@Component({
  selector: 'app-exercise-fields',
  imports: [FormsModule, IonButton, IonIcon, IonInput, IonItem, IonList],
  templateUrl: 'exercise-fields.component.html',
  styleUrl: 'exercise-fields.component.scss',
})
export class ExerciseFieldsComponent {
  readonly exercises = model.required<ExerciseDraft[]>();
  readonly unit = input.required<WeightUnit>();

  protected add(): void {
    this.exercises.update((exercises) => [...exercises, newExerciseDraft()]);
  }

  protected change(id: string, changes: Partial<ExerciseDraft>): void {
    this.exercises.update((exercises) =>
      exercises.map((exercise) => (exercise.id === id ? { ...exercise, ...changes } : exercise)),
    );
  }

  protected remove(id: string): void {
    this.exercises.update((exercises) => exercises.filter((exercise) => exercise.id !== id));
  }
}
