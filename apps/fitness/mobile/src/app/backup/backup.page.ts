import { Component, inject, signal } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToolbar,
  NavController,
  ViewWillEnter,
} from '@ionic/angular';

import { ProfileRepository } from '../profile/profile.repository';
import { ConfirmService } from '../shared/confirm.service';
import { today } from '../shared/dates';
import { toFormError } from '../shared/form-error';
import { WeighInReminder } from '../weigh-ins/weigh-in-reminder.service';
import { Backup, backupFileName, formatBackup, parseBackup } from './backup';
import { BackupFiles } from './backup-file.service';
import { BackupRepository } from './backup.repository';

const HOME_URL = '/tabs/today';

/** Saves all the data in a file and restores it. */
@Component({
  selector: 'app-backup',
  imports: [
    IonBackButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonTitle,
    IonToolbar,
  ],
  templateUrl: 'backup.page.html',
})
export class BackupPage implements ViewWillEnter {
  private readonly repository = inject(BackupRepository);
  private readonly files = inject(BackupFiles);
  private readonly confirm = inject(ConfirmService);
  private readonly profiles = inject(ProfileRepository);
  private readonly reminder = inject(WeighInReminder);
  private readonly navigation = inject(NavController);

  /** False in a new installation, where there is nothing to save or to lose. */
  protected readonly hasData = signal(true);
  protected readonly busy = signal(false);
  protected readonly result = signal('');
  protected readonly error = signal('');

  async ionViewWillEnter(): Promise<void> {
    this.hasData.set((await this.profiles.find()) !== undefined);
  }

  protected save(): Promise<void> {
    return this.runOnce(async () => {
      const content = formatBackup(await this.repository.create());
      if (await this.files.save(backupFileName(today()), content)) {
        this.result.set('Backup saved');
      }
    });
  }

  protected async restore(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    await this.runOnce(async () => {
      const backup = parseBackup(await file.text());
      if (!this.hasData()) {
        await this.repository.restore(backup);
        await this.navigation.navigateRoot(HOME_URL);
        await this.reminder.allow();
      } else if (await this.confirmReplacement(backup)) {
        await this.repository.restore(backup);
        await this.reminder.refresh();
        this.result.set(`Restored ${describeContent(backup)}`);
      }
    });
    // Otherwise choosing the same file again would do nothing.
    input.value = '';
  }

  private async confirmReplacement(backup: Backup): Promise<boolean> {
    const date = new Date(backup.createdAt).toLocaleString(undefined, {
      dateStyle: 'long',
      timeStyle: 'short',
    });
    const current = await this.repository.create();
    return this.confirm.confirm(
      'Replace all your data?',
      `The backup of ${date} has ${describeContent(backup)}. It replaces everything in the app,
      which now has ${describeContent(current)}.`,
      'Replace',
    );
  }

  private async runOnce(action: () => Promise<void>): Promise<void> {
    if (this.busy()) {
      return;
    }
    this.busy.set(true);
    this.result.set('');
    this.error.set('');
    try {
      await action();
    } catch (error) {
      this.error.set(toFormError(error));
    } finally {
      this.busy.set(false);
    }
  }
}

function describeContent({ tables }: Backup): string {
  const count = (table: string, one: string, many: string) => {
    const { length } = tables[table] ?? [];
    return `${length} ${length === 1 ? one : many}`;
  };
  return [
    count('weigh_ins', 'weight', 'weights'),
    count('workouts', 'workout', 'workouts'),
    count('routines', 'routine', 'routines'),
  ].join(', ');
}
