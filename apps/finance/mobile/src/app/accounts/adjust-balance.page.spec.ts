import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';
import { vi } from 'vitest';

import { CARD, WALLET, provideMemoryDatabase } from '../../testing/fixtures';
import { CategoryRepository } from '../categories/category.repository';
import { monthOf, today } from '../shared/dates';
import { TransactionRepository } from '../transactions/transaction.repository';
import { Account } from './account';
import { AccountRepository } from './account.repository';
import { AdjustBalancePage } from './adjust-balance.page';
import { ADJUSTMENT_CATEGORIES } from './balance-adjustment';

/** Gives the tests access to what the template uses. */
interface Page {
  balanceText: { set(value: string): void };
  adjustment(): { type: string; amount: number } | null;
  error(): string;
  save(): Promise<void>;
}

describe('AdjustBalancePage', () => {
  const navigation = { navigateBack: vi.fn() };
  let accounts: AccountRepository;

  beforeEach(async () => {
    vi.resetAllMocks();
    await provideMemoryDatabase();
    TestBed.configureTestingModule({
      providers: [{ provide: NavController, useValue: navigation }],
    });
    accounts = TestBed.inject(AccountRepository);
    await accounts.save(WALLET);
    await accounts.save(CARD);
  });

  async function adjust({ id }: Account, balance: string): Promise<Page> {
    const fixture = TestBed.createComponent(AdjustBalancePage);
    fixture.componentRef.setInput('id', id);
    await fixture.componentInstance.ngOnInit();
    const page = fixture.componentInstance as unknown as Page;
    page.balanceText.set(balance);
    await page.save();
    return page;
  }

  async function balanceOf({ id }: Account): Promise<number | undefined> {
    return (await accounts.list()).find((account) => account.id === id)?.balance;
  }

  it('has the form from the start, because the button looks for it only once', () => {
    const fixture = TestBed.createComponent(AdjustBalancePage);
    fixture.componentRef.setInput('id', WALLET.id);
    fixture.detectChanges();

    const { nativeElement } = fixture;
    const formId = nativeElement.querySelector('ion-button[type=submit]').getAttribute('form');
    expect(nativeElement.querySelector('form')?.id).toBe(formId);
  });

  it.each([
    ['85', 8500, 'expense', 1500],
    ['115', 11_500, 'income', 1500],
  ])('leaves the account with %s', async (text, balance, type, amount) => {
    await adjust(WALLET, text);

    expect(await balanceOf(WALLET)).toBe(balance);
    expect(await TestBed.inject(TransactionRepository).listByMonth(monthOf(today()))).toMatchObject(
      [{ type, amount, categoryName: 'Balance adjustment', date: today() }],
    );
    expect(navigation.navigateBack).toHaveBeenCalledWith('/tabs/accounts');
  });

  it('asks for the positive amount owed in a debt', async () => {
    await adjust(CARD, '320');

    expect(await balanceOf(CARD)).toBe(-32_000);
  });

  it('can adjust again, and keeps the name that the user gave to the category', async () => {
    await adjust(WALLET, '85');
    const categories = TestBed.inject(CategoryRepository);
    await categories.save({ ...ADJUSTMENT_CATEGORIES.expense, name: 'Forgotten' });
    await adjust(WALLET, '80');

    expect(await balanceOf(WALLET)).toBe(8000);
    expect((await categories.list()).map(({ name }) => name)).toContain('Forgotten');
  });

  it.each([
    ['', 'valid balance'],
    ['100', 'already has this balance'],
  ])('does not adjust with "%s"', async (text, message) => {
    const page = await adjust(WALLET, text);

    expect(page.adjustment()).toBeNull();
    expect(page.error()).toContain(message);
    expect(navigation.navigateBack).not.toHaveBeenCalled();
  });
});
