package org.linuxandroidenv.finance;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;

/**
 * Reminds the user to add their expenses. Only the next reminder is scheduled, and each one schedules
 * the following one. The settings are out of the database because they belong to this phone and are
 * needed while the app is closed.
 */
final class ExpenseReminder {

    private static final String PREFERENCES = "expense_reminder";
    private static final String ENABLED = "enabled";
    private static final String START = "start";
    private static final String END = "end";
    private static final String DEFAULT_START = "08:00";
    private static final String DEFAULT_END = "22:00";
    private static final String CHANNEL = "expenses";
    /** The tag keeps the notification apart from the ones of the payments, which have none. */
    private static final String TAG = "expense-reminder";
    private static final int ID = 1;
    /** The same page as the shortcut of the app icon: see app-shortcuts.service.ts. */
    private static final Uri NEW_EXPENSE = Uri.parse("finance-shortcut:expense");

    private final Context context;
    private final SharedPreferences preferences;

    ExpenseReminder(Context context) {
        this.context = context;
        preferences = context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
    }

    boolean isEnabled() {
        return preferences.getBoolean(ENABLED, false);
    }

    ReminderHours hours() {
        return new ReminderHours(
            LocalTime.parse(preferences.getString(START, DEFAULT_START)),
            LocalTime.parse(preferences.getString(END, DEFAULT_END))
        );
    }

    /** Saves the settings and applies them. */
    void change(boolean enabled, ReminderHours hours) {
        preferences
            .edit()
            .putBoolean(ENABLED, enabled)
            .putString(START, hours.start().toString())
            .putString(END, hours.end().toString())
            .apply();
        scheduleNext();
    }

    /** Replaces the scheduled reminder with the next one, or removes it if they are off. */
    void scheduleNext() {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent alarm = PendingIntent.getBroadcast(
            context,
            ID,
            new Intent(context, ExpenseReminderReceiver.class),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        if (!isEnabled()) {
            alarms.cancel(alarm);
            return;
        }
        long time = hours()
            .nextAfter(LocalDateTime.now())
            .atZone(ZoneId.systemDefault())
            .toInstant()
            .toEpochMilli();
        // An exact time needs a special permission, and some minutes make no difference here.
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, time, alarm);
    }

    /** Shows the reminder, in place of the previous one, if it is still wanted at this time. */
    void show() {
        if (!isEnabled() || !hours().include(LocalDateTime.now())) {
            return;
        }
        NotificationManager notifications = context.getSystemService(NotificationManager.class);
        notifications.createNotificationChannel(
            new NotificationChannel(
                CHANNEL,
                context.getString(R.string.expense_reminder_channel),
                NotificationManager.IMPORTANCE_DEFAULT
            )
        );
        Notification notification = new Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(context.getColor(R.color.notification))
            .setContentTitle(context.getString(R.string.expense_reminder_title))
            .setContentText(context.getString(R.string.expense_reminder_text))
            .setContentIntent(openNewExpense())
            .setAutoCancel(true)
            .build();
        notifications.notify(TAG, ID, notification);
    }

    private PendingIntent openNewExpense() {
        Intent intent = new Intent(Intent.ACTION_VIEW, NEW_EXPENSE, context, MainActivity.class);
        return PendingIntent.getActivity(
            context,
            ID,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }
}
