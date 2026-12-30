import { Backup, SCHEMA_VERSION, backupFileName, formatBackup, parseBackup } from './backup';

const BACKUP: Backup = {
  schemaVersion: SCHEMA_VERSION,
  createdAt: '2026-12-29T15:00:00.000Z',
  tables: { weigh_ins: [{ id: 'first', weight: 80_000 }] },
};

describe('backup file', () => {
  it('has a name with its day', () => {
    expect(backupFileName('2026-12-29')).toBe('fitness-backup-2026-12-29.json');
  });

  it('keeps the content of the backup', () => {
    expect(parseBackup(formatBackup(BACKUP))).toEqual(BACKUP);
  });

  it.each(['', 'photo', 'null', '[]', '{"tables":{}}', formatBackup(BACKUP).slice(0, -10)])(
    'rejects a file that is not a backup: %s',
    (text) => {
      expect(() => parseBackup(text)).toThrow('not a Fitness backup');
    },
  );

  it.each([
    { schemaVersion: undefined },
    { createdAt: 'yesterday' },
    { tables: null },
    { tables: { weigh_ins: {} } },
    { tables: { weigh_ins: [1] } },
  ])('rejects a damaged backup: %o', (changes) => {
    const text = formatBackup({ ...BACKUP, ...changes } as unknown as Backup);

    expect(() => parseBackup(text)).toThrow('damaged');
  });

  it('rejects a backup of a newer version', () => {
    const text = formatBackup({ ...BACKUP, schemaVersion: SCHEMA_VERSION + 1 });

    expect(() => parseBackup(text)).toThrow('Update the app');
  });
});
