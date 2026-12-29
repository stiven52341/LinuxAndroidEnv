import { Injectable, inject } from '@angular/core';

import { Database } from '../database/database';
import { Category } from './category';

/** Stores the categories. */
@Injectable({ providedIn: 'root' })
export class CategoryRepository {
  private readonly database = inject(Database);

  /** All the categories by name. */
  list(): Promise<Category[]> {
    return this.database.query<Category>(
      'SELECT id, name, type FROM categories ORDER BY name COLLATE NOCASE',
    );
  }

  /** Creates the category, or renames it if it exists. */
  save(category: Category): Promise<void> {
    return this.database.run(
      `INSERT INTO categories (id, name, type) VALUES (?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET name = excluded.name`,
      [category.id, category.name, category.type],
    );
  }

  /** Tells whether any transaction or budget uses the category, so it cannot be deleted. */
  async isInUse(id: string): Promise<boolean> {
    const rows = await this.database.query(
      `SELECT 1 FROM transactions WHERE category_id = ?
       UNION SELECT 1 FROM recurring_transactions WHERE category_id = ?
       UNION SELECT 1 FROM budgets WHERE category_id = ?`,
      [id, id, id],
    );
    return rows.length > 0;
  }

  /** Deletes a category that is not in use. */
  delete(id: string): Promise<void> {
    return this.database.run('DELETE FROM categories WHERE id = ?', [id]);
  }
}
