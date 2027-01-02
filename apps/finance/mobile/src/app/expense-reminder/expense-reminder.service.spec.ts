import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';
import { EXPENSE_REMINDER_PLUGIN, ExpenseReminder } from './expense-reminder.service';

const SETTINGS = { enabled: true, start: '08:00', end: '22:00' };

describe('ExpenseReminder', () => {
  const plugin = { getSettings: vi.fn(), saveSettings: vi.fn() };

  beforeEach(() => vi.resetAllMocks());

  function create(isNativePlatform = true): ExpenseReminder {
    TestBed.configureTestingModule({
      providers: [
        { provide: EXPENSE_REMINDER_PLUGIN, useValue: plugin },
        { provide: IS_NATIVE_PLATFORM, useValue: isNativePlatform },
      ],
    });
    return TestBed.inject(ExpenseReminder);
  }

  it('reads and saves the settings on the device', async () => {
    plugin.getSettings.mockResolvedValue(SETTINGS);
    const reminder = create();
    await reminder.save(SETTINGS);

    expect(await reminder.find()).toEqual(SETTINGS);
    expect(plugin.saveSettings).toHaveBeenCalledWith(SETTINGS);
  });

  it.each([
    { start: '', end: '22:00' },
    { start: '08:00', end: '' },
    { start: '08:00', end: '08:00' },
    { start: '22:00', end: '08:00' },
  ])('rejects the hours from "$start" to "$end"', async (hours) => {
    await expect(create().save({ enabled: true, ...hours })).rejects.toThrow(/time/);

    expect(plugin.saveSettings).not.toHaveBeenCalled();
  });

  it('does not use the plugin in a browser', async () => {
    const reminder = create(false);
    await reminder.save(SETTINGS);

    expect(await reminder.find()).toBeUndefined();
    expect(plugin.saveSettings).not.toHaveBeenCalled();
  });
});
