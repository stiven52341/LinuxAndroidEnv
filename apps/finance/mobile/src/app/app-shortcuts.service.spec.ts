import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { APP_PLUGIN, AppShortcuts } from './app-shortcuts.service';
import { IS_NATIVE_PLATFORM } from './database/sqlite-database';

describe('AppShortcuts', () => {
  const app = { addListener: vi.fn() };

  beforeEach(() => vi.resetAllMocks());

  function create(isNativePlatform: boolean): AppShortcuts {
    TestBed.configureTestingModule({
      providers: [
        { provide: APP_PLUGIN, useValue: app },
        { provide: IS_NATIVE_PLATFORM, useValue: isNativePlatform },
      ],
    });
    return TestBed.inject(AppShortcuts);
  }

  it('gives the page of a shortcut and ignores any other address', async () => {
    const action = vi.fn();
    await create(true).onOpen(action);
    const [[, open]] = app.addListener.mock.calls;

    open({ url: 'finance-shortcut:transfer' });
    open({ url: 'https://example.com/transactions/new' });

    expect(action.mock.calls).toEqual([['/transactions/new?newType=transfer']]);
  });

  it('does nothing in a browser', async () => {
    await create(false).onOpen(vi.fn());

    expect(app.addListener).not.toHaveBeenCalled();
  });
});
