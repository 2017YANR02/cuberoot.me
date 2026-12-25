package me.cuberoot.app;

import android.app.Activity;
import com.getcapacitor.PluginCall;

public final class SocialCallback extends Activity {
    static PluginCall pendingCall() { return null; }
    static void cancelIfPending(PluginCall expected) { }

    static void start(Activity activity, PluginCall call) {
        call.reject("UNAVAILABLE", "UNAVAILABLE");
    }
}
