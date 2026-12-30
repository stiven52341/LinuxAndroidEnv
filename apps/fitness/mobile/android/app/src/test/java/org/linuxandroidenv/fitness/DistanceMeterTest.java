package org.linuxandroidenv.fitness;

import static org.junit.Assert.assertEquals;

import org.junit.Test;
import org.linuxandroidenv.fitness.DistanceMeter.Position;

public class DistanceMeterTest {

    private static final double METERS_PER_DEGREE = 111_195;
    private static final double GOOD = 5;

    private final DistanceMeter meter = new DistanceMeter();

    /** Position some meters north of the start. */
    private static Position at(double meters, double error, long seconds) {
        return new Position(18.5 + meters / METERS_PER_DEGREE, -69.9, error, seconds * 1000);
    }

    @Test
    public void addsUpARun() {
        double total = 0;
        for (int second = 0; second <= 1000; second++) {
            total += meter.add(at(second * 3, GOOD, second));
        }

        assertEquals(3000, total, 15);
    }

    @Test
    public void addsUpASlowWalk() {
        double total = 0;
        for (int second = 0; second <= 1000; second++) {
            total += meter.add(at(second, GOOD, second));
        }

        assertEquals(1000, total, 15);
    }

    @Test
    public void measuresEastAndWestAtAnyLatitude() {
        meter.add(new Position(60, 10, GOOD, 0));

        // At 60 degrees, a degree of longitude is half as long as at the equator.
        assertEquals(55.6, meter.add(new Position(60, 10.001, GOOD, 60_000)), 0.1);
    }

    @Test
    public void addsNothingWhileThePhoneDoesNotMove() {
        double total = 0;
        for (int second = 0; second <= 1000; second++) {
            total += meter.add(at(second % 2 == 0 ? -4 : 4, GOOD, second));
        }

        assertEquals(0, total, 0);
    }

    @Test
    public void ignoresUnreliablePositions() {
        meter.add(at(0, GOOD, 0));

        assertEquals(0, meter.add(at(500, 60, 100)), 0);
        assertEquals(20, meter.add(at(20, GOOD, 110)), 0.1);
    }

    @Test
    public void ignoresImpossibleJumps() {
        meter.add(at(0, GOOD, 0));

        assertEquals(0, meter.add(at(400, GOOD, 1)), 0);
        assertEquals(20, meter.add(at(20, GOOD, 5)), 0.1);
    }

    @Test
    public void joinsTheEndsOfAGapInTheSignal() {
        meter.add(at(0, GOOD, 0));

        assertEquals(300, meter.add(at(300, GOOD, 100)), 0.5);
    }
}
