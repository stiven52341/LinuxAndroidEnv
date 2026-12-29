import { Pipe, PipeTransform } from '@angular/core';

import { formatAmount } from './money';

/** Shows minor units as an amount of money: `{{ amount | money: currency }}`. */
@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(minorUnits: number, currency: string): string {
    return formatAmount(minorUnits, currency);
  }
}
