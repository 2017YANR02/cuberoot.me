package me.cuberoot.app;

import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.install.model.UpdateAvailability;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Distribution")
public class DistributionPlugin extends Plugin {
    @PluginMethod
    public void checkPlayUpdate(PluginCall call) {
        if (!"play".equals(BuildConfig.DISTRIBUTION) || !"me.cuberoot.app".equals(getContext().getPackageName())) {
            call.resolve(new JSObject());
            return;
        }
        AppUpdateManagerFactory.create(getContext()).getAppUpdateInfo().addOnCompleteListener(task -> {
            if (!task.isSuccessful()) {
                call.reject("Google Play update check unavailable", task.getException());
                return;
            }
            AppUpdateInfo info = task.getResult();
            JSObject result = new JSObject();
            if (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                && info.availableVersionCode() > BuildConfig.VERSION_CODE) {
                result.put("versionCode", info.availableVersionCode());
            }
            call.resolve(result);
        });
    }

    @PluginMethod
    public void get(PluginCall call) {
        JSObject result = new JSObject();
        result.put("channel", BuildConfig.DISTRIBUTION);
        call.resolve(result);
    }
}
