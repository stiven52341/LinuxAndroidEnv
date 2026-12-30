import { TestBed } from '@angular/core/testing';
import { LocalNotificationSchema } from '@capacitor/local-notifications';
import { vi } from 'vitest';

import { CARD_PAYMENT, RENT } from '../../testing/fixtures';
import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';
import { Payment } from './payment';
import { LOCAL_NOTIFICATIONS, PaymentReminders } from './payment-reminders.service';
import { PaymentRepository } from './payment.repository';

describe('PaymentReminders', () => {
  const plugin = {
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    createChannel: vi.fn(),
    cancelAll: vi.fn(),
    schedule: vi.fn(),
  };
  const list = vi.fn<() => Promise<Payment[]>>();

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 0, 27, 10), toFake: ['Date'] });
    vi.resetAllMocks();
    plugin.checkPermissions.mockResolvedValue({ display: 'granted' });
    list.mockResolvedValue([{ ...RENT, repeatsMonthly: false }]);
  });

  afterEach(() => vi.useRealTimers());

  function create(isNativePlatform = true): PaymentReminders {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCAL_NOTIFICATIONS, useValue: plugin },
        { provide: IS_NATIVE_PLATFORM, useValue: isNativePlatform },
        { provide: PaymentRepository, useValue: { list } },
      ],
    });
    return TestBed.inject(PaymentReminders);
  }

  function scheduled(call = 0): LocalNotificationSchema[] {
    return plugin.schedule.mock.calls[call][0].notifications;
  }

  it('replaces the notifications with the ones that are still to come', async () => {
    await create().refresh();

    expect(plugin.cancelAll).toHaveBeenCalledOnce();
    // The one of the 27th at 9:00 already passed.
    expect(scheduled()).toMatchObject([
      { title: 'Rent', body: 'Due today', schedule: { at: new Date(2026, 0, 30, 9) } },
    ]);
  });

  it('gives each reminder a different and stable id that fits in 32 bits', async () => {
    list.mockResolvedValue([RENT, CARD_PAYMENT]);
    const reminders = create();
    await reminders.refresh();
    await reminders.refresh();

    const ids = scheduled().map(({ id }) => id);
    expect(ids.length).toBeGreaterThan(50);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => (id | 0) === id)).toBe(true);
    expect(scheduled(1).map(({ id }) => id)).toEqual(ids);
  });

  it('only cancels when there is nothing to remind', async () => {
    list.mockResolvedValue([]);
    await create().refresh();

    expect(plugin.cancelAll).toHaveBeenCalledOnce();
    expect(plugin.schedule).not.toHaveBeenCalled();
  });

  it('does nothing without permission or in a browser', async () => {
    plugin.checkPermissions.mockResolvedValue({ display: 'denied' });
    const reminders = create();
    await reminders.refresh();
    expect(await reminders.isAllowed()).toBe(false);
    TestBed.resetTestingModule();
    await create(false).allow();

    expect(plugin.requestPermissions).not.toHaveBeenCalled();
    expect(plugin.schedule).not.toHaveBeenCalled();
  });

  it('asks for permission before scheduling', async () => {
    await create().allow();

    expect(plugin.requestPermissions).toHaveBeenCalledOnce();
    expect(plugin.schedule).toHaveBeenCalledOnce();
  });

  it('keeps working after a failure of the plugin', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    plugin.schedule.mockRejectedValueOnce(new Error('failure'));
    const reminders = create();

    await reminders.refresh();
    await reminders.refresh();

    expect(log).toHaveBeenCalledOnce();
    expect(plugin.schedule).toHaveBeenCalledTimes(2);
  });
});
