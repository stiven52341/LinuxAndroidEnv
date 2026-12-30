package org.linuxandroidenv.fitness;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.IBinder;
import android.os.SystemClock;
import android.util.Log;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;

/**
 * Measures the distance of a run or a walk with the GPS. It is a foreground service, with its
 * notification, so that Android lets it continue while the screen is off. Only the total is stored:
 * the positions are never kept, so the app does not know where the user was.
 */
public class DistanceService extends Service implements LocationListener {

    private static final String TAG = "DistanceService";
    private static final String CHANNEL_ID = "distance";
    private static final int NOTIFICATION_ID = 1_000_000;
    private static final long UPDATE_MILLISECONDS = 1000;
    private static final long SIGNAL_MILLISECONDS = 15_000;
    private static final long NANOSECONDS_PER_MILLISECOND = 1_000_000;
    private static final String PREFERENCES = "distance";
    private static final String METERS = "meters";

    /** Moment of the last reliable position since the phone started, or zero if there is none. */
    private static volatile long lastSignal;

    private final DistanceMeter meter = new DistanceMeter();
    private boolean isMeasuring;

    static void start(Context context) {
        ContextCompat.startForegroundService(context, new Intent(context, DistanceService.class));
    }

    static void stop(Context context) {
        context.stopService(new Intent(context, DistanceService.class));
    }

    /** Meters measured since the last reset. */
    static float readMeters(Context context) {
        return preferences(context).getFloat(METERS, 0);
    }

    static void reset(Context context) {
        preferences(context).edit().remove(METERS).apply();
    }

    static boolean hasPermission(Context context) {
        return ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION)
            == PackageManager.PERMISSION_GRANTED;
    }

    static boolean isLocationEnabled(Context context) {
        return locationManager(context).isProviderEnabled(LocationManager.GPS_PROVIDER);
    }

    /** Tells whether reliable positions are arriving. */
    static boolean hasSignal() {
        return lastSignal > 0 && SystemClock.elapsedRealtime() - lastSignal < SIGNAL_MILLISECONDS;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            int type =
                Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                    ? ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
                    : 0;
            ServiceCompat.startForeground(this, NOTIFICATION_ID, createNotification(), type);
            measure();
        } catch (SecurityException | IllegalStateException | IllegalArgumentException error) {
            // The user can remove the permission at any moment, and some devices have no GPS.
            Log.w(TAG, "The distance cannot be measured", error);
            stopSelf();
        }
        // Android does not allow a service to use the location if it restarts it on its own. The app
        // starts it again when the user returns to the workout.
        return START_NOT_STICKY;
    }

    private void measure() {
        if (isMeasuring) {
            return;
        }
        locationManager(this)
            .requestLocationUpdates(LocationManager.GPS_PROVIDER, UPDATE_MILLISECONDS, 0, this);
        isMeasuring = true;
    }

    @Override
    public void onLocationChanged(Location location) {
        if (!location.hasAccuracy()) {
            return;
        }
        long time = location.getElapsedRealtimeNanos() / NANOSECONDS_PER_MILLISECOND;
        DistanceMeter.Position position =
            new DistanceMeter.Position(
                location.getLatitude(), location.getLongitude(), location.getAccuracy(), time);
        if (DistanceMeter.isReliable(position)) {
            lastSignal = time;
        }
        double meters = meter.add(position);
        if (meters > 0) {
            // Stored every time, so that nothing is lost if Android closes the app.
            float total = (float) (readMeters(this) + meters);
            preferences(this).edit().putFloat(METERS, total).apply();
        }
    }

    // Before Android 11 these two have no default implementation, and the app would crash.
    @Override
    public void onProviderEnabled(String provider) {}

    @Override
    public void onProviderDisabled(String provider) {}

    @Override
    public void onDestroy() {
        locationManager(this).removeUpdates(this);
        lastSignal = 0;
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private Notification createNotification() {
        NotificationChannel channel =
            new NotificationChannel(
                CHANNEL_ID,
                getString(R.string.distance_channel),
                NotificationManager.IMPORTANCE_LOW);
        getSystemService(NotificationManager.class).createNotificationChannel(channel);
        PendingIntent openApp =
            PendingIntent.getActivity(
                this, 0, new Intent(this, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(getString(R.string.distance_title))
            .setContentText(getString(R.string.distance_text))
            .setContentIntent(openApp)
            .setOngoing(true)
            .build();
    }

    private static LocationManager locationManager(Context context) {
        return context.getSystemService(LocationManager.class);
    }

    private static SharedPreferences preferences(Context context) {
        return context.getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
    }
}
