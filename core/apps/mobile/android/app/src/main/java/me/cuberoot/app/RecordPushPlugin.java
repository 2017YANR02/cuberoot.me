package me.cuberoot.app;

import android.Manifest;
import android.app.NotificationManager;
import android.os.Build;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.igexin.sdk.PushManager;

@CapacitorPlugin(name = "RecordPush", permissions = {
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
})
public class RecordPushPlugin extends Plugin {
    private volatile boolean requested = false;
    private boolean initialized = false;

    private boolean configured() { return !BuildConfig.GETUI_APP_ID.isEmpty(); }
    private boolean consented() {
        return getContext().getSharedPreferences("record_push", 0).getBoolean(MainActivity.CONSENT_KEY, false);
    }
    private boolean permitted() {
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
    }
    private void resolveStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("configured", configured());
        result.put("authorized", configured() && consented() && permitted());
        result.put("enabled", requested && permitted() && consented());
        result.put("clientId", initialized ? PushManager.getInstance().getClientid(getContext()) : "");
        call.resolve(result);
    }
    @PluginMethod public void status(PluginCall call) { resolveStatus(call); }

    @PluginMethod public void authorize(PluginCall call) { requestConsent(call); }
    @PluginMethod public void start(PluginCall call) { requestConsent(call); }

    private void requestConsent(PluginCall call) {
        if (!configured()) { resolveStatus(call); return; }
        // Launch-time authorization respects "Later". An explicit opt-in (the JS side marks a
        // user-driven authorize, and start() only follows a passed authorize) clears it and prompts.
        boolean explicit = "start".equals(call.getMethodName()) || Boolean.TRUE.equals(call.getBoolean("explicit", false));
        if (explicit) MainActivity.deferred = false;
        else if (MainActivity.deferred && !consented()) { resolveStatus(call); return; }
        // Only clear a persisted stop after confirming this request is not deferred.
        var prefs = getContext().getSharedPreferences("record_push", 0);
        if (prefs.getBoolean("stopped", false)) prefs.edit().remove("stopped").apply();
        requested = true;
        if (consented()) { completeConsent(call); return; }
        getActivity().runOnUiThread(() -> MainActivity.prompt(getActivity(), () -> {
            if (!requested) { resolveStatus(call); return; }
            prefs.edit().putBoolean(MainActivity.CONSENT_KEY, true).apply();
            if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notifications") != PermissionState.GRANTED) {
                requestPermissionForAlias("notifications", call, "permissionResult");
            } else { completeConsent(call); }
        }, () -> {
            requested = false;
            resolveStatus(call);
        }));
    }

    @PermissionCallback private void permissionResult(PluginCall call) { completeConsent(call); }
    private void completeConsent(PluginCall call) {
        if ("start".equals(call.getMethodName())) initialize(call);
        else resolveStatus(call);
    }
    private void initialize(PluginCall call) {
        if (requested && consented() && permitted()) {
            PushVendor.initialize(getContext().getApplicationContext());
            PushManager manager = PushManager.getInstance();
            manager.setIndividuationPush(getContext(), false);
            manager.setLinkMerge(getContext(), false);
            manager.setScenePush(getContext(), false);
            manager.setEmergencyPush(getContext(), false);
            manager.setImeiEnable(getContext(), false);
            manager.setImsiEnable(getContext(), false);
            manager.setMacEnable(getContext(), false);
            manager.setIccIdEnable(getContext(), false);
            manager.setSerialNumberEnable(getContext(), false);
            manager.setAdvertisingIdEnable(getContext(), false);
            manager.setCellInfoEnable(getContext(), false);
            PushManager.getInstance().preInit(getContext().getApplicationContext());
            PushManager.getInstance().initialize(getContext());
            PushManager.getInstance().turnOnPush(getContext());
            initialized = true;
        }
        resolveStatus(call);
    }

    @PluginMethod public void stop(PluginCall call) {
        var prefs = getContext().getSharedPreferences("record_push", 0);
        if (!prefs.getBoolean("stopped", false)) prefs.edit().putBoolean("stopped", true).apply();
        MainActivity.deferred = false;
        requested = false;
        if (configured() && consented()) PushManager.getInstance().turnOffPush(getContext());
        NotificationManager manager = (NotificationManager) getContext().getSystemService(android.content.Context.NOTIFICATION_SERVICE);
        if (manager != null) manager.cancelAll();
        resolveStatus(call);
    }
}
