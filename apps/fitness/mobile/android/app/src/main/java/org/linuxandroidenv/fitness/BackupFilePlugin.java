package org.linuxandroidenv.fitness;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

/**
 * Creates a file where the user chooses, with the file picker of Android, so the app needs no
 * storage permission. It takes two calls because Android can save the options of the first one while
 * the picker is open, and fails if they are as large as a backup.
 */
@CapacitorPlugin(name = "BackupFile")
public class BackupFilePlugin extends Plugin {

    private static final String REPLACE_CONTENT = "wt";

    /** Asks where to create a file and returns its URI, or nothing if the user cancels. */
    @PluginMethod
    public void choose(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("mimeType"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name"));
        startActivityForResult(call, intent, "onChosen");
    }

    @ActivityCallback
    private void onChosen(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        JSObject response = new JSObject();
        Intent data = result.getData();
        if (result.getResultCode() == Activity.RESULT_OK && data != null && data.getData() != null) {
            response.put("uri", data.getData().toString());
        }
        call.resolve(response);
    }

    /** Replaces the content of a file. */
    @PluginMethod
    public void write(PluginCall call) {
        Uri uri = Uri.parse(call.getString("uri", ""));
        byte[] content = call.getString("content", "").getBytes(StandardCharsets.UTF_8);
        try (OutputStream output = getContext().getContentResolver().openOutputStream(uri, REPLACE_CONTENT)) {
            if (output == null) {
                throw new IOException("The storage did not open the file");
            }
            output.write(content);
        } catch (IOException | SecurityException | IllegalArgumentException error) {
            call.reject("The file could not be written", error);
            return;
        }
        call.resolve();
    }
}
