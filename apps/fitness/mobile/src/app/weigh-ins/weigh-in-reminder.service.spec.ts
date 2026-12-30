import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { PROFILE } from '../../testing/fixtures';
import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';
import { ProfileRepository } from '../profile/profile.repository';
import { LOCAL_NOTIFICATIONS, WeighInReminder } from './weigh-in-reminder.service';
import { WeighInRepository } from './weigh-in.repository';

describe('WeighInReminder', () => {
  const plugin = {
    checkPermissions: vi.fn(),
    requestPermissions: vi.fn(),
    createChannel: vi.fn(),
    cancelAll: vi.fn(),
    schedule: vi.fn(),
    addListener: vi.fn(),
  };
  const find = vi.fn();
  const findLast = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 1, 20, 10), toFake: ['Date'] });
    vi.resetAllMocks();
    plugin.checkPermissions.mockResolvedValue({ display: 'granted' });
    find.mockResolvedValue(PROFILE);
    findLast.mockResolvedValue({ id: 'a', date: '2026-01-15', weight: 80_000 });
  });

  afterEach(() => vi.useRealTimers());

  function create(isNativePlatform = true): WeighInReminder {
    TestBed.configureTestingModule({
      providers: [
        { provide: LOCAL_NOTIFICATIONS, useValue: plugin },
        { provide: IS_NATIVE_PLATFORM, useValue: isNativePlatform },
        { provide: ProfileRepository, useValue: { find } },
        { provide: WeighInRepository, useValue: { findLast } },
      ],
    });
    return TestBed.inject(WeighInReminder);
  }

  it('schedules the ones that are still to come', async () => {
    await create().refresh();

    const [[{ notifications }]] = plugin.schedule.mock.calls;
    expect(plugin.cancelAll).toHaveBeenCalledOnce();
    // The one of February 15 already passed.
    expect(notifications).toHaveLength(11);
    expect(notifications[0].schedule.at).toEqual(new Date(2026, 2, 15, 9));
  });

  it('only cancels when there is nothing to remind', async () => {
    find.mockResolvedValue({ ...PROFILE, weighInFrequency: 'never' });
    await create().refresh();

    expect(plugin.cancelAll).toHaveBeenCalledOnce();
    expect(plugin.schedule).not.toHaveBeenCalled();
  });

  it('does nothing without permission or in a browser', async () => {
    plugin.checkPermissions.mockResolvedValue({ display: 'denied' });
    await create().allow();
    expect(plugin.requestPermissions).toHaveBeenCalledOnce();
    TestBed.resetTestingModule();
    const inBrowser = create(false);
    await inBrowser.allow();
    await inBrowser.onTap(vi.fn());

    expect(plugin.requestPermissions).toHaveBeenCalledOnce();
    expect(plugin.addListener).not.toHaveBeenCalled();
    expect(plugin.schedule).not.toHaveBeenCalled();
  });

  it('keeps working after a failure of the plugin', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    plugin.schedule.mockRejectedValueOnce(new Error('failure'));
    const reminder = create();

    await reminder.refresh();
    await reminder.refresh();

    expect(log).toHaveBeenCalledOnce();
    expect(plugin.schedule).toHaveBeenCalledTimes(2);
  });
});
