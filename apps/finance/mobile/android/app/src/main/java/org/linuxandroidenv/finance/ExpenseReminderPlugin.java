package org.linuxandroidenv.finance;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.time.DateTimeException;
import java.time.LocalTime;

/** Lets the app read and change the settings of the reminder to add expenses. */
@CapacitorPlugin(name = "ExpenseReminder")
public class ExpenseReminderPlugin extends Plugin {

    private ExpenseReminder reminder;

    /** Also schedules the next reminder, because Android deletes it if the app is force stopped. */
    @Override
    public void load() {
        reminder = new ExpenseReminder(getContext());
        reminder.scheduleNext();
    }

    /** Returns whether the reminder is on and its first and last time, as `HH:mm`. */
    @PluginMethod
    public void getSettings(PluginCall call) {
        ReminderHours hours = reminder.hours();
        call.resolve(
            new JSObject()
                .put("enabled", reminder.isEnabled())
                .put("start", hours.start().toString())
                .put("end", hours.end().toString())
        );
    }

    /** Changes the settings and schedules the next reminder. */
    @PluginMethod
    public void saveSettings(PluginCall call) {
        try {
            ReminderHours hours = new ReminderHours(
                LocalTime.parse(call.getString("start", "")),
                LocalTime.parse(call.getString("end", ""))
            );
            reminder.change(call.getBoolean("enabled", false), hours);
        } catch (DateTimeException | IllegalArgumentException error) {
            call.reject("The hours of the reminder are not valid", error);
            return;
        }
        call.resolve();
    }
}
