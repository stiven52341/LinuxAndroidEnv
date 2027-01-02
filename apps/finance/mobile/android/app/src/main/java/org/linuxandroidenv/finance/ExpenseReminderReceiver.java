package org.linuxandroidenv.finance;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Runs at the time of each reminder, and when the phone starts, because that deletes the alarms. */
public class ExpenseReminderReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        ExpenseReminder reminder = new ExpenseReminder(context);
        if (!Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) {
            reminder.show();
        }
        reminder.scheduleNext();
    }
}
