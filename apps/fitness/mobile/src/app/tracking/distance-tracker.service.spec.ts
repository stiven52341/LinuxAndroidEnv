import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';
import { DISTANCE_PLUGIN, DistanceTracker } from './distance-tracker.service';

describe('DistanceTracker', () => {
  const plugin = { start: vi.fn(), stop: vi.fn(), reset: vi.fn(), read: vi.fn() };

  beforeEach(() => vi.resetAllMocks());

  function create(isNativePlatform: boolean): DistanceTracker {
    TestBed.configureTestingModule({
      providers: [
        { provide: DISTANCE_PLUGIN, useValue: plugin },
        { provide: IS_NATIVE_PLATFORM, useValue: isNativePlatform },
      ],
    });
    return TestBed.inject(DistanceTracker);
  }

  it('gives the distance measured by the phone', async () => {
    plugin.read.mockResolvedValue({ meters: 1_200, signal: 'good' });

    expect(await create(true).read()).toEqual({ meters: 1_200, signal: 'good' });
  });

  it('does not stop the workout if the phone fails', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    plugin.start.mockRejectedValue(new Error('failure'));

    await expect(create(true).start()).resolves.toBeUndefined();

    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it('measures nothing in a browser', async () => {
    const tracker = create(false);
    await tracker.start();

    expect(await tracker.read()).toBeUndefined();
    expect(plugin.start).not.toHaveBeenCalled();
  });
});
