package org.linuxandroidenv.fitness;

/**
 * Adds up the distance between the positions of the GPS. It ignores the ones that are not reliable:
 * a phone that does not move still receives slightly different positions, which would add up.
 */
final class DistanceMeter {

    private static final double EARTH_RADIUS_METERS = 6_371_008.8;
    private static final double MAX_ERROR_METERS = 25;
    /** Shorter moves can be only noise. They are not lost: they count once they add up to this. */
    private static final double MIN_MOVE_METERS = 10;
    /** Faster than any runner, so it is an error of the GPS or a vehicle. */
    private static final double MAX_METERS_PER_SECOND = 12;
    private static final double MILLISECONDS_PER_SECOND = 1000;

    /** Position with its possible error in meters and its moment in milliseconds. */
    record Position(double latitude, double longitude, double error, long time) {}

    private Position last;

    /** Tells whether a position is good enough to measure with it. */
    static boolean isReliable(Position position) {
        return position.error() <= MAX_ERROR_METERS;
    }

    /** Receives a position and returns the meters that it adds, which can be zero. */
    double add(Position position) {
        if (!isReliable(position)) {
            return 0;
        }
        if (last == null) {
            last = position;
            return 0;
        }
        double meters = metersBetween(last, position);
        double seconds = (position.time() - last.time()) / MILLISECONDS_PER_SECOND;
        boolean isNoise = meters < Math.max(MIN_MOVE_METERS, position.error());
        if (isNoise || meters > seconds * MAX_METERS_PER_SECOND) {
            return 0;
        }
        last = position;
        return meters;
    }

    /** Haversine formula: distance over the surface of the Earth. */
    private static double metersBetween(Position from, Position to) {
        double fromLatitude = Math.toRadians(from.latitude());
        double toLatitude = Math.toRadians(to.latitude());
        double halfLatitude = Math.sin((toLatitude - fromLatitude) / 2);
        double halfLongitude = Math.sin(Math.toRadians(to.longitude() - from.longitude()) / 2);
        double chord =
            halfLatitude * halfLatitude
                + Math.cos(fromLatitude) * Math.cos(toLatitude) * halfLongitude * halfLongitude;
        return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(chord)));
    }
}
