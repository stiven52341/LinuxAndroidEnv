import { Component, computed, input, output } from '@angular/core';

import { addMonths, formatMonth } from './dates';
import { StepToolbarComponent } from './step-toolbar.component';

/** Toolbar to move between months. */
@Component({
  selector: 'app-month-picker',
  imports: [StepToolbarComponent],
  template: `<app-step-toolbar unit="month" [label]="label()" (move)="move($event)" />`,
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
