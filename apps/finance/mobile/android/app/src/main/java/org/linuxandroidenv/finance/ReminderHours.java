package org.linuxandroidenv.finance;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.LocalTime;

/** Hours of every day when the user wants to be reminded, and the times to do it. */
record ReminderHours(LocalTime start, LocalTime end) {

    static final Duration INTERVAL = Duration.ofMinutes(15);

    ReminderHours {
        if (!start.isBefore(end)) {
            throw new IllegalArgumentException("The reminders must end after they start");
        }
    }

    /**
     * First reminder after a moment. Times are counted from the start of the day and not from the last
     * reminder, so the delays of Android do not add up.
     */
    LocalDateTime nextAfter(LocalDateTime now) {
        LocalDateTime first = now.toLocalDate().atTime(start);
        if (now.isBefore(first)) {
            return first;
        }
        long passed = Duration.between(first, now).toMillis() / INTERVAL.toMillis();
        LocalDateTime next = first.plus(INTERVAL.multipliedBy(passed + 1));
        return next.isAfter(now.toLocalDate().atTime(end)) ? first.plusDays(1) : next;
    }

    /** Tells whether a reminder can be shown. The last one of the day can arrive late. */
    boolean include(LocalDateTime now) {
        LocalDateTime first = now.toLocalDate().atTime(start);
        LocalDateTime limit = now.toLocalDate().atTime(end).plus(INTERVAL);
        return !now.isBefore(first) && now.isBefore(limit);
    }
}
