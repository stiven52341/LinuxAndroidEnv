import { Component, input, output } from '@angular/core';
import { IonButton, IonButtons, IonIcon, IonTitle, IonToolbar } from '@ionic/angular';

/** Toolbar with a text and arrows to go to the previous and the next one. */
@Component({
  selector: 'app-step-toolbar',
  imports: [IonButton, IonButtons, IonIcon, IonTitle, IonToolbar],
  template: `
    <ion-toolbar>
      <ion-buttons slot="start">
        <ion-button [attr.aria-label]="'Previous ' + unit()" (click)="move.emit(-1)">
          <ion-icon slot="icon-only" name="chevron-back" aria-hidden="true"></ion-icon>
        </ion-button>
      </ion-buttons>
      <ion-title class="ion-text-center" aria-live="polite">{{ label() }}</ion-title>
      <ion-buttons slot="end">
        <ion-button [attr.aria-label]="'Next ' + unit()" (click)="move.emit(1)">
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
export class StepToolbarComponent {
  /** What is shown now. */
  readonly label = input.required<string>();
  /** What the arrows move by, such as "month", for screen readers. */
  readonly unit = input.required<string>();
  /** -1 to go back and 1 to go forward. */
  readonly move = output<1 | -1>();
}
