package org.linuxandroidenv.finance;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertThrows;
import static org.junit.Assert.assertTrue;

import java.time.LocalDateTime;
import java.time.LocalTime;
import org.junit.Test;

public class ReminderHoursTest {

    private final ReminderHours hours = new ReminderHours(LocalTime.of(8, 0), LocalTime.of(22, 0));

    private static LocalDateTime at(int day, int hour, int minute) {
        return LocalDateTime.of(2027, 1, day, hour, minute);
    }

    @Test
    public void startsAtTheFirstHour() {
        assertEquals(at(2, 8, 0), hours.nextAfter(at(2, 3, 20)));
    }

    @Test
    public void remindsEvery15Minutes() {
        assertEquals(at(2, 8, 15), hours.nextAfter(at(2, 8, 0)));
        assertEquals(at(2, 8, 30), hours.nextAfter(at(2, 8, 15)));
    }

    @Test
    public void doesNotAddUpDelays() {
        assertEquals(at(2, 8, 30), hours.nextAfter(at(2, 8, 24)));
    }

    @Test
    public void continuesTheNextDayAfterTheLastHour() {
        assertEquals(at(2, 22, 0), hours.nextAfter(at(2, 21, 50)));
        assertEquals(at(3, 8, 0), hours.nextAfter(at(2, 22, 0)));
        assertEquals(at(3, 8, 0), hours.nextAfter(at(2, 23, 30)));
    }

    @Test
    public void doesNotPassTheLastHourNearMidnight() {
        ReminderHours late = new ReminderHours(LocalTime.of(8, 0), LocalTime.of(23, 59));

        assertEquals(at(3, 8, 0), late.nextAfter(at(2, 23, 50)));
    }

    @Test
    public void includesOnlyTheChosenHoursAndTheDelayOfTheLastReminder() {
        assertFalse(hours.include(at(2, 7, 59)));
        assertTrue(hours.include(at(2, 8, 0)));
        assertTrue(hours.include(at(2, 22, 10)));
        assertFalse(hours.include(at(2, 22, 15)));
    }

    @Test
    public void rejectsHoursThatEndBeforeTheyStart() {
        assertThrows(
            IllegalArgumentException.class,
            () -> new ReminderHours(LocalTime.of(22, 0), LocalTime.of(8, 0))
        );
    }
}
