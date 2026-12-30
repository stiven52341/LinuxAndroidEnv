import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonFooter,
  IonHeader,
  IonInput,
  IonItem,
  IonRouterLink,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import { today } from '../shared/dates';
import { toFormError } from '../shared/form-error';
import { formatNumber } from '../shared/numbers';
import { bmiCategory, bodyMassIndex } from '../weigh-ins/bmi';
import { toWeighIn, validBodyWeight } from '../weigh-ins/weigh-in';
import { WeighInReminder } from '../weigh-ins/weigh-in-reminder.service';
import { WeighInRepository } from '../weigh-ins/weigh-in.repository';
import { EMPTY_PROFILE_DRAFT, ProfileDraft, toProfile, validAge, validHeight } from './profile';
import { ProfileFieldsComponent } from './profile-fields.component';
import { ProfileRepository } from './profile.repository';

const FIRST_URL = '/tabs/progress';
const DEFAULT_FREQUENCY = 'monthly';

/** First page: asks for what the app needs to know about the user. */
@Component({
  selector: 'app-welcome',
  imports: [
    FormsModule,
    IonButton,
    IonContent,
    IonFooter,
    IonHeader,
    IonInput,
    IonItem,
    IonRouterLink,
    IonTitle,
    IonToolbar,
    ProfileFieldsComponent,
    RouterLink,
  ],
  templateUrl: 'welcome.page.html',
})
export class WelcomePage {
  private readonly profiles = inject(ProfileRepository);
  private readonly weighIns = inject(WeighInRepository);
  private readonly reminder = inject(WeighInReminder);
  private readonly navigation = inject(NavController);
  /** The same one if saving fails and the user tries again. */
  private readonly weighInId = crypto.randomUUID();

  protected readonly draft = signal<ProfileDraft>(EMPTY_PROFILE_DRAFT);
  protected readonly weightText = signal('');
  protected readonly error = signal('');
  /** Body mass index as soon as there is enough to calculate it. */
  protected readonly bmi = computed(() => {
    const height = validHeight(this.draft());
    const weight = validBodyWeight(this.weightText(), this.draft().weightUnit);
    const age = validAge(this.draft().birthDate);
    if (height === null || weight === null || age === null) {
      return null;
    }
    const index = bodyMassIndex(weight, height);
    return { text: formatNumber(index), category: bmiCategory(index, age) };
  });

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      const profile = toProfile(this.draft(), DEFAULT_FREQUENCY);
      const weighIn = toWeighIn(this.weighInId, today(), this.weightText(), profile.weightUnit);
      // The profile goes last: once it exists, this page does not open again.
      await this.weighIns.save(weighIn);
      await this.profiles.save(profile);
      await this.navigation.navigateRoot(FIRST_URL);
      await this.reminder.allow();
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }
}
