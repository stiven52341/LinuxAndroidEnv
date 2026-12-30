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

import { ProfileRepository } from '../profile/profile.repository';
import { ConfirmService } from '../shared/confirm.service';
import { today } from '../shared/dates';
import { toFormError } from '../shared/form-error';
import { WeightUnit, toWeightText } from '../shared/weight';
import { toWeighIn } from './weigh-in';
import { WeighInReminder } from './weigh-in-reminder.service';
import { WeighInRepository } from './weigh-in.repository';

const LIST_URL = '/tabs/progress';

/** Form to add, edit or delete the weight of a day. */
@Component({
  selector: 'app-weigh-in-form',
  imports: [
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
  templateUrl: 'weigh-in-form.page.html',
})
export class WeighInFormPage implements OnInit {
  private readonly repository = inject(WeighInRepository);
  private readonly profiles = inject(ProfileRepository);
  private readonly reminder = inject(WeighInReminder);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the weigh-in to edit, from the route. Not present when creating one. */
  readonly id = input<string>();

  protected readonly unit = signal<WeightUnit>('kg');
  protected readonly date = signal(today());
  protected readonly weightText = signal('');
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    const { weightUnit } = await this.profiles.get();
    this.unit.set(weightUnit);
    const weighIn = (await this.repository.list()).find(({ id }) => id === this.id());
    if (weighIn) {
      this.date.set(weighIn.date);
      this.weightText.set(toWeightText(weighIn.weight, weightUnit));
    }
  }

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      const id = this.id() ?? crypto.randomUUID();
      await this.repository.save(toWeighIn(id, this.date(), this.weightText(), this.unit()));
      await this.close();
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }

  protected async delete(id: string): Promise<void> {
    if (await this.confirm.confirmDeletion('Delete this weight?')) {
      await this.repository.delete(id);
      await this.close();
    }
  }

  /** The reminders follow the last weigh-in, so any change can move them. */
  private async close(): Promise<void> {
    await this.reminder.refresh();
    await this.navigation.navigateBack(LIST_URL);
  }
}
