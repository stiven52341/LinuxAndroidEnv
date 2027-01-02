import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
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
  IonRouterLink,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import { CurrencyPickerComponent } from '../currencies/currency-picker.component';
import { ConfirmService } from '../shared/confirm.service';
import { InvalidInputError, requireText, toFormError } from '../shared/form-error';
import { negateAmount, parseAmount, toAmountText } from '../shared/money';
import { Account } from './account';
import { ACCOUNT_TYPES, AccountType, accountTypeInfo } from './account-type';
import { AccountRepository } from './account.repository';
import { parseClosingDay } from './credit-card';

const LIST_URL = '/tabs/accounts';

/** Form to create, edit or delete an account. */
@Component({
  selector: 'app-account-form',
  imports: [
    CurrencyPickerComponent,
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
    IonRouterLink,
    IonSelect,
    IonSelectOption,
    IonTitle,
    IonToolbar,
    RouterLink,
  ],
  templateUrl: 'account-form.page.html',
})
export class AccountFormPage implements OnInit {
  private readonly repository = inject(AccountRepository);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the account to edit, from the route. Not present when creating one. */
  readonly id = input<string>();

  protected readonly types = ACCOUNT_TYPES;
  protected readonly name = signal('');
  protected readonly type = signal<AccountType>('checking');
  protected readonly isDebt = computed(() => accountTypeInfo(this.type()).isDebt);
  protected readonly currency = signal('');
  /** Opening balance or, in a debt, the positive amount that is owed. */
  protected readonly openingBalanceText = signal('0');
  protected readonly isCard = computed(() => this.type() === 'credit_card');
  protected readonly creditLimitText = signal('');
  protected readonly closingDayText = signal('');
  protected readonly inUse = signal(false);
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    const accounts = await this.repository.list();
    const id = this.id();
    const account = accounts.find((candidate) => candidate.id === id);
    if (account) {
      this.name.set(account.name);
      this.type.set(account.type);
      this.openingBalanceText.set(
        toAmountText(this.applySign(account.openingBalance), account.currency),
      );
      if (account.creditLimit !== null) {
        this.creditLimitText.set(toAmountText(account.creditLimit, account.currency));
      }
      this.closingDayText.set(String(account.closingDay ?? ''));
      this.inUse.set(await this.repository.isInUse(account.id));
    }
    this.currency.set((account ?? accounts[0])?.currency ?? '');
  }

  protected changeType(type: AccountType): void {
    const wasDebt = this.isDebt();
    this.type.set(type);
    // An existing balance keeps its meaning. In a new account the user has just typed the amount.
    if (this.id() && wasDebt !== this.isDebt()) {
      const amount = parseAmount(this.openingBalanceText(), this.currency());
      if (amount) {
        this.openingBalanceText.set(toAmountText(negateAmount(amount), this.currency()));
      }
    }
  }

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      await this.repository.save(this.toAccount());
      await this.navigation.navigateBack(LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }

  protected async delete(id: string): Promise<void> {
    if (await this.confirm.confirmDeletion('Delete this account?')) {
      await this.repository.delete(id);
      await this.navigation.navigateBack(LIST_URL);
    }
  }

  private toAccount(): Account {
    const name = requireText(this.name(), 'Enter a name');
    const currency = requireText(this.currency(), 'Choose a currency');
    const openingBalance = parseAmount(this.openingBalanceText(), currency);
    if (openingBalance === null) {
      throw new InvalidInputError('Enter a valid balance, without thousands separators');
    }
    return {
      id: this.id() ?? crypto.randomUUID(),
      name,
      type: this.type(),
      currency,
      openingBalance: this.applySign(openingBalance),
      creditLimit: this.isCard() ? this.parseCreditLimit(currency) : null,
      closingDay: this.isCard() ? parseClosingDay(this.closingDayText()) : null,
    };
  }

  private parseCreditLimit(currency: string): number | null {
    if (!this.creditLimitText().trim()) {
      return null;
    }
    const limit = parseAmount(this.creditLimitText(), currency);
    if (limit === null || limit <= 0) {
      throw new InvalidInputError('Enter a valid credit limit, without thousands separators');
    }
    return limit;
  }

  /** Converts a stored balance into the amount of the form, and the other way around. */
  private applySign(amount: number): number {
    return this.isDebt() ? negateAmount(amount) : amount;
  }
}
