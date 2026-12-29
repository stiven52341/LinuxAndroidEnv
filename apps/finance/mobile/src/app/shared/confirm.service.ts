import { Injectable, inject } from '@angular/core';
import { AlertController } from '@ionic/angular/lazy';

const CONFIRM_ROLE = 'destructive';

/** Asks the user before deleting data. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly alerts = inject(AlertController);

  /** Shows a question and tells whether the user chose to delete. */
  async confirmDeletion(header: string, message = ''): Promise<boolean> {
    const alert = await this.alerts.create({
      header,
      message,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete', role: CONFIRM_ROLE },
      ],
    });
    await alert.present();
    return (await alert.onDidDismiss()).role === CONFIRM_ROLE;
  }
}
