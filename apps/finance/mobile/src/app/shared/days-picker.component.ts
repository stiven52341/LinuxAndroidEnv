import { Component, computed, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonInput, IonItem, IonList, IonToggle } from '@ionic/angular';

import { monthOf, today } from './dates';
import { Interval, intervalPresets } from './schedule';

/** Part of a form to choose some days, with shortcuts, and whether they repeat every month. */
@Component({
  selector: 'app-days-picker',
  imports: [FormsModule, IonButton, IonInput, IonItem, IonList, IonToggle],
  templateUrl: 'days-picker.component.html',
  styleUrl: 'days-picker.component.scss',
})
export class DaysPickerComponent {
  readonly startDate = model.required<string>();
  readonly endDate = model.required<string>();
  readonly repeatsMonthly = model.required<boolean>();

  /** Shortcuts for the month of the chosen first day. */
  protected readonly presets = computed(() =>
    intervalPresets(monthOf(this.startDate() || today())),
  );

  protected isChosen({ start, end }: Interval): boolean {
    return start === this.startDate() && end === this.endDate();
  }

  protected choose({ start, end }: Interval): void {
    this.startDate.set(start);
    this.endDate.set(end);
  }
}
