import { TestBed } from '@angular/core/testing';

import { FOOD_ID, HOUSING_ID, provideMemoryDatabase } from '../../testing/fixtures';
import { BudgetRepository } from '../budgets/budget.repository';
import { CategoryRepository } from './category.repository';

describe('CategoryRepository', () => {
  let categories: CategoryRepository;

  beforeEach(async () => {
    await provideMemoryDatabase();
    categories = TestBed.inject(CategoryRepository);
  });

  it('starts with expense and income categories', async () => {
    const types = new Set((await categories.list()).map(({ type }) => type));

    expect(types).toEqual(new Set(['expense', 'income']));
  });

  it('renames a category', async () => {
    await categories.save({ id: FOOD_ID, name: 'Groceries', type: 'expense' });

    expect((await categories.list()).find(({ id }) => id === FOOD_ID)?.name).toBe('Groceries');
  });

  it('detects categories used by a budget', async () => {
    await TestBed.inject(BudgetRepository).save({
      id: 'budget',
      categoryId: FOOD_ID,
      currency: 'EUR',
      monthlyLimit: 100,
    });

    expect(await categories.isInUse(FOOD_ID)).toBe(true);
    expect(await categories.isInUse(HOUSING_ID)).toBe(false);
  });
});
