import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule, NavController } from '@ionic/angular/lazy';

import { ConfirmService } from '../shared/confirm.service';
import { InvalidInputError, requireText, toFormError } from '../shared/form-error';
import { parseAmount, toAmountText } from '../shared/money';
import { Account } from './account';
import { AccountRepository } from './account.repository';

const LIST_URL = '/tabs/accounts';

/** Form to create, edit or delete an account. */
@Component({
  selector: 'app-account-form',
  imports: [FormsModule, IonicModule],
  templateUrl: 'account-form.page.html',
})
export class AccountFormPage implements OnInit {
  private readonly repository = inject(AccountRepository);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the account to edit, from the route. Not present when creating one. */
  readonly id = input<string>();

  protected readonly currencies = listCurrencies();
  protected readonly name = signal('');
  protected readonly currency = signal('');
  protected readonly openingBalanceText = signal('0');
  protected readonly inUse = signal(false);
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    const accounts = await this.repository.list();
    const id = this.id();
    const account = accounts.find((candidate) => candidate.id === id);
    if (account) {
      this.name.set(account.name);
      this.openingBalanceText.set(toAmountText(account.openingBalance, account.currency));
      this.inUse.set(await this.repository.isInUse(account.id));
    }
    this.currency.set((account ?? accounts[0])?.currency ?? '');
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
    return { id: this.id() ?? crypto.randomUUID(), name, currency, openingBalance };
  }
}

function listCurrencies(): { code: string; label: string }[] {
  const names = new Intl.DisplayNames(undefined, { type: 'currency' });
  return Intl.supportedValuesOf('currency').map((code) => ({
    code,
    label: `${code} – ${names.of(code)}`,
  }));
}
