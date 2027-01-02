import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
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

import { today } from '../shared/dates';
import { InvalidInputError, toFormError } from '../shared/form-error';
import { negateAmount, parseAmount } from '../shared/money';
import { MoneyPipe } from '../shared/money.pipe';
import { AccountWithBalance, isDebtAccount } from './account';
import { AccountRepository } from './account.repository';
import { toAdjustment } from './balance-adjustment';
import { BalanceAdjustmentRepository } from './balance-adjustment.repository';

const LIST_URL = '/tabs/accounts';

/** Form to correct the balance of an account when some transactions were not recorded. */
@Component({
  selector: 'app-adjust-balance',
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
    MoneyPipe,
  ],
  templateUrl: 'adjust-balance.page.html',
})
export class AdjustBalancePage implements OnInit {
  private readonly accounts = inject(AccountRepository);
  private readonly adjustments = inject(BalanceAdjustmentRepository);
  private readonly navigation = inject(NavController);

  /** Id of the account, from the route. */
  readonly id = input.required<string>();

  protected readonly account = signal<AccountWithBalance | undefined>(undefined);
  protected readonly isDebt = computed(() => {
    const account = this.account();
    return account !== undefined && isDebtAccount(account);
  });
  /** Real balance or, in a debt, the positive amount that is owed. */
  protected readonly balanceText = signal('');
  /** What would be recorded with the balance typed so far. */
  protected readonly adjustment = computed(() => {
    const account = this.account();
    const balance = account && this.parseBalance(account);
    return account && typeof balance === 'number' ? toAdjustment(account, balance, today()) : null;
  });
  protected readonly error = signal('');
  protected readonly saving = signal(false);

  async ngOnInit(): Promise<void> {
    this.account.set((await this.accounts.list()).find(({ id }) => id === this.id()));
  }

  /** Converts a stored balance into the amount to show, and the other way around. */
  protected applySign(amount: number): number {
    return this.isDebt() ? negateAmount(amount) : amount;
  }

  protected async save(): Promise<void> {
    const account = this.account();
    if (!account || this.saving()) {
      return;
    }
    this.error.set('');
    this.saving.set(true);
    try {
      if (this.parseBalance(account) === null) {
        throw new InvalidInputError('Enter a valid balance, without thousands separators');
      }
      const adjustment = this.adjustment();
      if (!adjustment) {
        throw new InvalidInputError('The account already has this balance');
      }
      await this.adjustments.create(adjustment);
      await this.navigation.navigateBack(LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    } finally {
      this.saving.set(false);
    }
  }

  private parseBalance({ currency }: AccountWithBalance): number | null {
    const amount = parseAmount(this.balanceText(), currency);
    return amount === null ? null : this.applySign(amount);
  }
}
