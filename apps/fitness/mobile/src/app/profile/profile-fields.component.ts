import { Component, computed, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonInput, IonItem, IonLabel, IonList, IonSegment, IonSegmentButton } from '@ionic/angular';

import { today } from '../shared/dates';
import { HeightText, HeightUnit } from './height';
import { ProfileDraft, changeHeightUnit, validAge } from './profile';

/** Part of a form with the date of birth, the height and the units. */
@Component({
  selector: 'app-profile-fields',
  imports: [FormsModule, IonInput, IonItem, IonLabel, IonList, IonSegment, IonSegmentButton],
  templateUrl: 'profile-fields.component.html',
  styleUrl: 'profile-fields.component.scss',
})
export class ProfileFieldsComponent {
  readonly draft = model.required<ProfileDraft>();

  protected readonly today = today();
  protected readonly age = computed(() => validAge(this.draft().birthDate));

  protected change(changes: Partial<ProfileDraft>): void {
    this.draft.update((draft) => ({ ...draft, ...changes }));
  }

  protected changeHeight(changes: Partial<HeightText>): void {
    this.change({ heightText: { ...this.draft().heightText, ...changes } });
  }

  protected changeHeightUnit(unit: HeightUnit): void {
    this.draft.update((draft) => changeHeightUnit(draft, unit));
  }
}
