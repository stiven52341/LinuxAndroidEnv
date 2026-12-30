import { Component, OnInit, inject, input, signal } from '@angular/core';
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
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular';

import { ConfirmService } from '../shared/confirm.service';
import { requireText, toFormError } from '../shared/form-error';
import { CategoryType } from './category';
import { CategoryRepository } from './category.repository';

const LIST_URL = '/categories';

/** Form to create, rename or delete a category. */
@Component({
  selector: 'app-category-form',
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
    IonLabel,
    IonList,
    IonSegment,
    IonSegmentButton,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: 'category-form.page.html',
})
export class CategoryFormPage implements OnInit {
  private readonly repository = inject(CategoryRepository);
  private readonly navigation = inject(NavController);
  private readonly confirm = inject(ConfirmService);

  /** Id of the category to edit, from the route. Not present when creating one. */
  readonly id = input<string>();

  protected readonly name = signal('');
  protected readonly type = signal<CategoryType>('expense');
  protected readonly inUse = signal(false);
  protected readonly error = signal('');

  async ngOnInit(): Promise<void> {
    const category = (await this.repository.list()).find(({ id }) => id === this.id());
    if (category) {
      this.name.set(category.name);
      this.type.set(category.type);
      this.inUse.set(await this.repository.isInUse(category.id));
    }
  }

  protected async save(): Promise<void> {
    this.error.set('');
    try {
      const name = requireText(this.name(), 'Enter a name');
      const id = this.id() ?? crypto.randomUUID();
      await this.repository.save({ id, name, type: this.type() });
      await this.navigation.navigateBack(LIST_URL);
    } catch (error) {
      this.error.set(toFormError(error));
    }
  }

  protected async delete(id: string): Promise<void> {
    if (await this.confirm.confirmDeletion('Delete this category?')) {
      await this.repository.delete(id);
      await this.navigation.navigateBack(LIST_URL);
    }
  }
}
