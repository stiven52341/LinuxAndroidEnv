import { Component, computed, input, output } from '@angular/core';
import { IonicModule } from '@ionic/angular/lazy';

import { addMonths, formatMonth } from './dates';

/** Toolbar to move between months. */
@Component({
  selector: 'app-month-picker',
  imports: [IonicModule],
  template: `
    <ion-toolbar>
      <ion-buttons slot="start">
        <ion-button aria-label="Previous month" (click)="move(-1)">
          <ion-icon slot="icon-only" name="chevron-back" aria-hidden="true"></ion-icon>
        </ion-button>
      </ion-buttons>
      <ion-title class="ion-text-center">{{ label() }}</ion-title>
      <ion-buttons slot="end">
        <ion-button aria-label="Next month" (click)="move(1)">
          <ion-icon slot="icon-only" name="chevron-forward" aria-hidden="true"></ion-icon>
        </ion-button>
      </ion-buttons>
    </ion-toolbar>
  `,
  // Ionic adds the space of the status bar to the first toolbar of each parent, but here the
  // toolbar of the page above already has it.
  styles: `
    :host ion-toolbar {
      padding-top: 0;
    }

    ion-title {
      font-size: 1rem;
      font-weight: 600;
    }
  `,
})
export class MonthPickerComponent {
  /** Month shown, as `YYYY-MM`. */
  readonly month = input.required<string>();
  /** Month chosen by the user. */
  readonly monthChange = output<string>();

  protected readonly label = computed(() => formatMonth(this.month()));

  protected move(months: number): void {
    this.monthChange.emit(addMonths(this.month(), months));
  }
}
