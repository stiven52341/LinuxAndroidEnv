import { WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavController } from '@ionic/angular';
import { vi } from 'vitest';

import { PaymentReminders } from '../payments/payment-reminders.service';
import { InvalidInputError } from '../shared/form-error';
import { ExpenseReminderPage } from './expense-reminder.page';
import { ExpenseReminder } from './expense-reminder.service';

/** Gives the tests access to what the template uses. */
interface Page {
  enabled: WritableSignal<boolean>;
  start: WritableSignal<string>;
  blocked(): boolean;
  error(): string;
  ngOnInit(): Promise<void>;
  save(): Promise<void>;
}

describe('ExpenseReminderPage', () => {
  const reminder = { find: vi.fn(), save: vi.fn() };
  const notifications = { allow: vi.fn(), isAllowed: vi.fn() };
  const navigation = { navigateBack: vi.fn() };
  let page: Page;

  beforeEach(() => {
    vi.resetAllMocks();
    notifications.isAllowed.mockResolvedValue(true);
    TestBed.configureTestingModule({
      providers: [
        { provide: ExpenseReminder, useValue: reminder },
        { provide: PaymentReminders, useValue: notifications },
        { provide: NavController, useValue: navigation },
      ],
    }).overrideTemplate(ExpenseReminderPage, '');
    page = TestBed.createComponent(ExpenseReminderPage).componentInstance as unknown as Page;
  });

  it('asks for permission when the reminder is turned on', async () => {
    page.enabled.set(true);
    await page.save();

    expect(reminder.save).toHaveBeenCalledWith({ enabled: true, start: '08:00', end: '22:00' });
    expect(notifications.allow).toHaveBeenCalledOnce();
    expect(navigation.navigateBack).toHaveBeenCalledWith('/tabs/more');
  });

  it('does not ask for permission when it is turned off', async () => {
    await page.save();

    expect(reminder.save).toHaveBeenCalledWith({ enabled: false, start: '08:00', end: '22:00' });
    expect(notifications.allow).not.toHaveBeenCalled();
    expect(navigation.navigateBack).toHaveBeenCalled();
  });

  it('stays open to tell that the phone blocks the notifications', async () => {
    notifications.isAllowed.mockResolvedValue(false);
    page.enabled.set(true);
    await page.save();

    expect(page.blocked()).toBe(true);
    expect(navigation.navigateBack).not.toHaveBeenCalled();
  });

  it('shows the saved settings and whether they are blocked', async () => {
    reminder.find.mockResolvedValue({ enabled: true, start: '09:30', end: '20:00' });
    notifications.isAllowed.mockResolvedValue(false);
    await page.ngOnInit();

    expect(page.enabled()).toBe(true);
    expect(page.start()).toBe('09:30');
    expect(page.blocked()).toBe(true);
  });

  it('explains why the hours are not valid', async () => {
    reminder.save.mockRejectedValue(new InvalidInputError('Choose the first time'));
    await page.save();

    expect(page.error()).toBe('Choose the first time');
    expect(navigation.navigateBack).not.toHaveBeenCalled();
  });
});
