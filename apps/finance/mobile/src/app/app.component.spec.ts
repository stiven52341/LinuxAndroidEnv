import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular/lazy';
import { vi } from 'vitest';

import { AppComponent } from './app.component';
import { AppShortcuts } from './app-shortcuts.service';
import { PaymentReminders } from './payments/payment-reminders.service';
import { RecurringTransactionRepository } from './recurring/recurring-transaction.repository';
import { today } from './shared/dates';

describe('AppComponent', () => {
  const recurring = { createDue: vi.fn().mockResolvedValue(undefined) };
  const reminders = { refresh: vi.fn(), onTap: vi.fn() };
  const shortcuts = { onOpen: vi.fn() };
  const navigation = { navigateForward: vi.fn() };

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [AppComponent],
      providers: [
        { provide: RecurringTransactionRepository, useValue: recurring },
        { provide: PaymentReminders, useValue: reminders },
        { provide: AppShortcuts, useValue: shortcuts },
        { provide: NavController, useValue: navigation },
      ],
    }).overrideTemplate(AppComponent, '');
    TestBed.createComponent(AppComponent).detectChanges();
  });

  it('updates what depends on the day when the app returns to the foreground', async () => {
    document.dispatchEvent(new Event('visibilitychange'));

    expect(recurring.createDue).toHaveBeenCalledWith(today());
    await vi.waitFor(() => expect(reminders.refresh).toHaveBeenCalled());
  });

  it('opens the payments when a reminder is tapped', () => {
    const [[openPayments]] = reminders.onTap.mock.calls;
    openPayments();

    expect(navigation.navigateForward).toHaveBeenCalledWith('/payments');
  });

  it('opens the page of a shortcut', async () => {
    await vi.waitFor(() => expect(shortcuts.onOpen).toHaveBeenCalled());
    const [[openPage]] = shortcuts.onOpen.mock.calls;
    openPage('/payments');

    expect(navigation.navigateForward).toHaveBeenCalledWith('/payments');
  });
});
