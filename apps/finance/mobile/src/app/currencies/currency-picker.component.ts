import { Component, computed, input, model, signal, viewChild } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonSearchbar,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { currencyLabel, searchCurrencies } from './currency';

/** Form row that shows a currency and opens a searchable list to choose another one. */
@Component({
  selector: 'app-currency-picker',
  imports: [
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonSearchbar,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: 'currency-picker.component.html',
  styleUrl: 'currency-picker.component.scss',
})
export class CurrencyPickerComponent {
  /** Code of the chosen currency, or an empty text. */
  readonly value = model.required<string>();
  readonly disabled = input(false);

  protected readonly isOpen = signal(false);
  protected readonly query = signal('');
  protected readonly results = computed(() => searchCurrencies(this.query()));
  protected readonly label = computed(() => currencyLabel(this.value()));
  private readonly searchbar = viewChild(IonSearchbar);

  protected open(): void {
    this.query.set('');
    this.isOpen.set(true);
  }

  protected async focusSearch(): Promise<void> {
    await this.searchbar()?.setFocus();
  }

  protected choose(code: string): void {
    this.value.set(code);
    this.isOpen.set(false);
  }
}
