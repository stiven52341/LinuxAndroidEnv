import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';
import { BACKUP_FILE_PLUGIN, BackupFiles } from './backup-file.service';

describe('BackupFiles', () => {
  const plugin = { choose: vi.fn(), write: vi.fn() };
  let files: BackupFiles;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: BACKUP_FILE_PLUGIN, useValue: plugin },
        { provide: IS_NATIVE_PLATFORM, useValue: true },
      ],
    });
    files = TestBed.inject(BackupFiles);
  });

  it('writes the file that the user chose', async () => {
    plugin.choose.mockResolvedValue({ uri: 'content://file' });

    expect(await files.save('backup.json', '{}')).toBe(true);
    expect(plugin.write).toHaveBeenCalledWith({ uri: 'content://file', content: '{}' });
  });

  it('writes nothing if the user cancels', async () => {
    plugin.choose.mockResolvedValue({});

    expect(await files.save('backup.json', '{}')).toBe(false);
    expect(plugin.write).not.toHaveBeenCalled();
  });
});
