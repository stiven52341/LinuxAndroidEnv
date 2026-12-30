package org.linuxandroidenv.fitness;

import android.Manifest;
import android.content.Context;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Lets the web app start and read the measure of {@link DistanceService}. */
@CapacitorPlugin(
    name = "Distance",
    permissions =
        @Permission(
            alias = DistancePlugin.LOCATION,
            // Android ignores a request for the exact location without the approximate one.
            strings = {
                Manifest.permission.ACCESS_COARSE_LOCATION,
                Manifest.permission.ACCESS_FINE_LOCATION
            }))
public class DistancePlugin extends Plugin {

    static final String LOCATION = "location";

    /** Measures, or continues after a stop. Asks for the location if the user has not decided. */
    @PluginMethod
    public void start(PluginCall call) {
        if (DistanceService.hasPermission(getContext())) {
            startService(call);
        } else {
            requestPermissionForAlias(LOCATION, call, "onPermissionAnswered");
        }
    }

    @PermissionCallback
    private void onPermissionAnswered(PluginCall call) {
        if (DistanceService.hasPermission(getContext())) {
            startService(call);
        } else {
            call.resolve();
        }
    }

    /** Stops measuring and keeps the distance. */
    @PluginMethod
    public void stop(PluginCall call) {
        DistanceService.stop(getContext());
        call.resolve();
    }

    /** Stops measuring and forgets the distance. */
    @PluginMethod
    public void reset(PluginCall call) {
        DistanceService.stop(getContext());
        DistanceService.reset(getContext());
        call.resolve();
    }

    /** Returns the meters measured and whether they can be measured now. */
    @PluginMethod
    public void read(PluginCall call) {
        Context context = getContext();
        JSObject response = new JSObject();
        response.put("meters", Math.round(DistanceService.readMeters(context)));
        response.put("signal", signal(context));
        call.resolve(response);
    }

    private static String signal(Context context) {
        if (!DistanceService.hasPermission(context)) {
            return "denied";
        }
        if (!DistanceService.isLocationEnabled(context)) {
            return "off";
        }
        return DistanceService.hasSignal() ? "good" : "searching";
    }

    private void startService(PluginCall call) {
        try {
            DistanceService.start(getContext());
        } catch (IllegalStateException error) {
            call.reject("The distance cannot be measured now", error);
            return;
        }
        call.resolve();
    }
}
