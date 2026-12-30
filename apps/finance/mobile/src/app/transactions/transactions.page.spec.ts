import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { provideMemoryDatabase, saveAccounts } from '../../testing/fixtures';
import { TransactionsPage } from './transactions.page';

describe('TransactionsPage', () => {
  beforeEach(async () => {
    await provideMemoryDatabase();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  /** Texts of the buttons offered to start. */
  async function startButtons(): Promise<(string | undefined)[]> {
    const fixture = TestBed.createComponent(TransactionsPage);
    await fixture.componentInstance.ionViewWillEnter();
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    return Array.from(page.querySelectorAll('.empty ion-button'), (button) =>
      button.textContent?.trim(),
    );
  }

  it('offers to restore a backup while there are no accounts', async () => {
    expect(await startButtons()).toEqual(['Create account', 'Restore a backup']);
  });

  it('offers nothing to start once there are accounts', async () => {
    await saveAccounts();

    expect(await startButtons()).toEqual([]);
  });
});
