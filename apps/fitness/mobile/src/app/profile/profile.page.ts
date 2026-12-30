import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonRouterLink,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { toFormError } from '../shared/form-error';
import { WeighInReminder } from '../weigh-ins/weigh-in-reminder.service';
import { WeighInFrequency } from '../weigh-ins/weigh-in-schedule';
import { EMPTY_PROFILE_DRAFT, ProfileDraft, toProfile, toProfileDraft } from './profile';
import { ProfileFieldsComponent } from './profile-fields.component';
import { ProfileRepository } from './profile.repository';

/** What the app knows about the user, its units and its reminder. */
@Component({
  selector: 'app-profile',
  imports: [
    FormsModule,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonRouterLink,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToolbar,
    ProfileFieldsComponent,
    RouterLink,
  ],
  templateUrl: 'profile.page.html',
})
export class ProfilePage implements ViewWillEnter {
  private readonly repository = inject(ProfileRepository);
  private readonly reminder = inject(WeighInReminder);

  protected readonly draft = signal<ProfileDraft>(EMPTY_PROFILE_DRAFT);
  protected readonly frequency = signal<WeighInFrequency>('never');
  protected readonly reminderAllowed = signal(true);
  protected readonly result = signal('');
  protected readonly error = signal('');
  protected readonly frequencies: { value: WeighInFrequency; label: string }[] = [
    { value: 'weekly', label: 'Every week' },
    { value: 'biweekly', label: 'Every two weeks' },
    { value: 'monthly', label: 'Every month' },
    { value: 'never', label: 'Never' },
  ];

  async ionViewWillEnter(): Promise<void> {
    const profile = await this.repository.get();
    this.draft.set(toProfileDraft(profile));
    this.frequency.set(profile.weighInFrequency);
    this.result.set('');
    this.error.set('');
    this.reminderAllowed.set(await this.reminder.isAllowed());
  }

  protected async save(): Promise<void> {
    this.result.set('');
    this.error.set('');
    try {
      await this.repository.save(toProfile(this.draft(), this.frequency()));
      this.result.set('Saved');
      await (this.frequency() === 'never' ? this.reminder.refresh() : this.reminder.allow());
      this.reminderAllowed.set(await this.reminder.isAllowed());
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }
}
