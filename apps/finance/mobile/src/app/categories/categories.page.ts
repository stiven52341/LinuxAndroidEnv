import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonFab,
  IonFabButton,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonRouterLink,
  IonTitle,
  IonToolbar,
  ViewWillEnter,
} from '@ionic/angular';

import { Category } from './category';
import { CategoryRepository } from './category.repository';

/** Categories grouped by the kind of transaction they classify. */
@Component({
  selector: 'app-categories',
  imports: [
    IonBackButton,
    IonButtons,
    IonContent,
    IonFab,
    IonFabButton,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonRouterLink,
    IonTitle,
    IonToolbar,
    RouterLink,
  ],
  templateUrl: 'categories.page.html',
})
export class CategoriesPage implements ViewWillEnter {
  private readonly repository = inject(CategoryRepository);
  private readonly categories = signal<Category[]>([]);

  protected readonly groups = computed(() => [
    { title: 'Expenses', categories: this.categories().filter(({ type }) => type === 'expense') },
    { title: 'Income', categories: this.categories().filter(({ type }) => type === 'income') },
  ]);

  async ionViewWillEnter(): Promise<void> {
    this.categories.set(await this.repository.list());
  }
}
