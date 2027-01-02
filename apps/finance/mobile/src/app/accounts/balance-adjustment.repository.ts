import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { Transaction } from '../transactions/transaction';
import { insertIfMissing } from '../transactions/transaction.repository';
import { ADJUSTMENT_CATEGORIES } from './balance-adjustment';

/** Stores the adjustments of balances. Once stored, they are like any other transaction. */
@Injectable({ providedIn: 'root' })
export class BalanceAdjustmentRepository {
  private readonly database = inject(Database);

  /**
   * Creates an adjustment, and its category if it does not exist: the user can have deleted it, or
   * restored a backup without it.
   */
  create(adjustment: Transaction): Promise<void> {
    const { id, name, type } =
      adjustment.type === 'income' ? ADJUSTMENT_CATEGORIES.income : ADJUSTMENT_CATEGORIES.expense;
    return this.database.runAll([
      {
        statement:
          'INSERT INTO categories (id, name, type) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING',
        values: [id, name, type],
      },
      insertIfMissing(adjustment),
    ]);
  }
}
