import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonButton,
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

import { Profile } from '../profile/profile';
import { ProfileRepository } from '../profile/profile.repository';
import { ageOn, formatShortDate, today } from '../shared/dates';
import { formatNumber } from '../shared/numbers';
import { formatWeight, formatWeightChange } from '../shared/weight';
import { bmiCategory, bodyMassIndex } from './bmi';
import { WeighIn, withChanges } from './weigh-in';
import { WeighInRepository } from './weigh-in.repository';
import { WeightChartComponent } from './weight-chart.component';

/** Weight and body mass index, and how they change. */
@Component({
  selector: 'app-progress',
  imports: [
    IonButton,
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
    WeightChartComponent,
  ],
  templateUrl: 'progress.page.html',
})
export class ProgressPage implements ViewWillEnter {
  private readonly profiles = inject(ProfileRepository);
  private readonly repository = inject(WeighInRepository);

  protected readonly profile = signal<Profile | undefined>(undefined);
  /** From the oldest one. */
  protected readonly weighIns = signal<WeighIn[]>([]);
  protected readonly history = computed(() => withChanges(this.weighIns()).reverse());
  protected readonly current = computed(() => this.history().at(0));
  protected readonly totalChange = computed(() => {
    const [first] = this.weighIns();
    const current = this.current();
    return current && current.id !== first.id ? current.weight - first.weight : null;
  });

  protected readonly formatShortDate = formatShortDate;
  protected readonly formatWeight = formatWeight;
  protected readonly formatWeightChange = formatWeightChange;

  async ionViewWillEnter(): Promise<void> {
    this.weighIns.set(await this.repository.list());
    this.profile.set(await this.profiles.get());
  }

  protected bmi(weight: number, { height, birthDate }: Profile) {
    const index = bodyMassIndex(weight, height);
    return {
      text: formatNumber(index),
      category: bmiCategory(index, ageOn(today(), birthDate)),
    };
  }
}
