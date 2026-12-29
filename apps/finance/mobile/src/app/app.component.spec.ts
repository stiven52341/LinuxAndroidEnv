import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { AppComponent } from './app.component';
import { RecurringTransactionRepository } from './recurring/recurring-transaction.repository';
import { today } from './shared/dates';

describe('AppComponent', () => {
  it('creates the due transactions when the app returns to the foreground', () => {
    const recurring = { createDue: vi.fn().mockResolvedValue(undefined) };
    TestBed.configureTestingModule({
      declarations: [AppComponent],
      providers: [{ provide: RecurringTransactionRepository, useValue: recurring }],
    }).overrideTemplate(AppComponent, '');
    TestBed.createComponent(AppComponent);

    document.dispatchEvent(new Event('visibilitychange'));

    expect(recurring.createDue).toHaveBeenCalledWith(today());
  });
});
