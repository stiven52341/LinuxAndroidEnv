import { DOCUMENT, Injectable, InjectionToken, inject } from '@angular/core';
import { registerPlugin } from '@capacitor/core';

import { IS_NATIVE_PLATFORM } from '../database/sqlite-database';

const MIME_TYPE = 'application/json';

/** Native plugin of this app, in `BackupFilePlugin.java`. */
export interface BackupFilePlugin {
  /** Asks where to create a file. There is no `uri` if the user cancels. */
  choose(options: { name: string; mimeType: string }): Promise<{ uri?: string }>;
  /** Replaces the content of a file chosen before. */
  write(options: { uri: string; content: string }): Promise<void>;
}

/** Access to the native plugin. */
export const BACKUP_FILE_PLUGIN = new InjectionToken<BackupFilePlugin>('BACKUP_FILE_PLUGIN', {
  providedIn: 'root',
  factory: () => registerPlugin<BackupFilePlugin>('BackupFile'),
});

/** Saves backups where the user chooses. */
@Injectable({ providedIn: 'root' })
export class BackupFiles {
  private readonly plugin = inject(BACKUP_FILE_PLUGIN);
  private readonly isNativePlatform = inject(IS_NATIVE_PLATFORM);
  private readonly document = inject(DOCUMENT);

  /** Saves a file and tells whether it was saved: the user can cancel. */
  async save(name: string, content: string): Promise<boolean> {
    if (!this.isNativePlatform) {
      this.download(name, content);
      return true;
    }
    const { uri } = await this.plugin.choose({ name, mimeType: MIME_TYPE });
    if (!uri) {
      return false;
    }
    await this.plugin.write({ uri, content });
    return true;
  }

  private download(name: string, content: string): void {
    const url = URL.createObjectURL(new Blob([content], { type: MIME_TYPE }));
    const link = this.document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    URL.revokeObjectURL(url);
  }
}
