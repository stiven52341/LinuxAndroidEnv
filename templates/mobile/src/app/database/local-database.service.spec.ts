import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import {
  IS_NATIVE_PLATFORM,
  LocalDatabaseService,
  SQLITE_CONNECTION,
} from './local-database.service';

describe('LocalDatabaseService', () => {
  const database = { open: vi.fn(), execute: vi.fn() };
  const sqlite = {
    checkConnectionsConsistency: vi.fn(),
    isConnection: vi.fn(),
    createConnection: vi.fn(),
    retrieveConnection: vi.fn(),
  };

  function createService(isNativePlatform: boolean): LocalDatabaseService {
    TestBed.configureTestingModule({
      providers: [
        { provide: SQLITE_CONNECTION, useValue: sqlite },
        { provide: IS_NATIVE_PLATFORM, useValue: isNativePlatform },
      ],
    });
    return TestBed.inject(LocalDatabaseService);
  }

  beforeEach(() => {
    vi.resetAllMocks();
    sqlite.checkConnectionsConsistency.mockResolvedValue({ result: false });
    sqlite.isConnection.mockResolvedValue({ result: false });
    sqlite.createConnection.mockResolvedValue(database);
    sqlite.retrieveConnection.mockResolvedValue(database);
  });

  it('creates and opens the database on a device', async () => {
    const service = createService(true);

    await service.openOnDevice();

    expect(sqlite.createConnection).toHaveBeenCalledOnce();
    expect(database.open).toHaveBeenCalledOnce();
    expect(service.connection).toBe(database);
  });

  it('enforces foreign keys outside a transaction', async () => {
    await createService(true).openOnDevice();

    expect(database.execute).toHaveBeenCalledWith('PRAGMA foreign_keys = ON;', false);
  });

  it('reuses an existing connection', async () => {
    sqlite.checkConnectionsConsistency.mockResolvedValue({ result: true });
    sqlite.isConnection.mockResolvedValue({ result: true });
    const service = createService(true);

    await service.openOnDevice();

    expect(sqlite.createConnection).not.toHaveBeenCalled();
    expect(service.connection).toBe(database);
  });

  it('does not open a database in a browser', async () => {
    const service = createService(false);

    await service.openOnDevice();

    expect(sqlite.createConnection).not.toHaveBeenCalled();
    expect(() => service.connection).toThrow('not open');
  });

  it('stays closed when opening fails', async () => {
    database.open.mockRejectedValue(new Error('disk full'));
    const service = createService(true);

    await expect(service.openOnDevice()).rejects.toThrow('disk full');
    expect(() => service.connection).toThrow('not open');
  });
});
