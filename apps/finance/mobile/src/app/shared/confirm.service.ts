import { Injectable, inject } from '@angular/core';
import { AlertController } from '@ionic/angular/lazy';

const CONFIRM_ROLE = 'destructive';

/** Asks the user before losing data. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly alerts = inject(AlertController);

  /** Shows a question and tells whether the user chose to delete. */
  confirmDeletion(header: string, message = ''): Promise<boolean> {
    return this.confirm(header, message, 'Delete');
  }

  /** Shows a question and tells whether the user chose the action. */
  async confirm(header: string, message: string, action: string): Promise<boolean> {
    const alert = await this.alerts.create({
      header,
      message,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: action, role: CONFIRM_ROLE },
      ],
    });
    await alert.present();
    return (await alert.onDidDismiss()).role === CONFIRM_ROLE;
  }
}
