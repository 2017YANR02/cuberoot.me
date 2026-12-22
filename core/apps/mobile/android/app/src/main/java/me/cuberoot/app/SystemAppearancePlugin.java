package me.cuberoot.app;

import android.content.res.Configuration;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SystemAppearance")
public class SystemAppearancePlugin extends Plugin {
    @PluginMethod
    public void apply(PluginCall call) {
        boolean dark = call.getBoolean("dark", false);
        CubeRootTheme theme = CubeRootTheme.save(
            getContext(),
            dark,
            call.getString("background"),
            call.getString("popover"),
            call.getString("foreground"),
            call.getString("muted"),
            call.getString("mutedForeground"),
            call.getString("primary"),
            call.getString("primaryForeground"),
            call.getString("accent"),
            call.getString("border")
        );
        getActivity().runOnUiThread(() -> {
            CubeRootTheme.applyWindowChrome(getActivity(), getBridge() != null ? getBridge().getWebView() : null, theme);
            call.resolve();
        });
    }

    @Override
    public void load() {
        super.load();
        reapply();
    }

    @Override
    protected void handleOnStart() {
        super.handleOnStart();
        reapply();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        reapply();
    }

    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        reapply();
    }

    private void reapply() {
        if (getActivity() == null) return;
        Runnable apply = () -> {
            if (getActivity() == null || getActivity().isFinishing() || getActivity().isDestroyed()) return;
            CubeRootTheme.applyWindowChrome(getActivity(), getBridge() != null ? getBridge().getWebView() : null);
        };
        getActivity().runOnUiThread(() -> {
            apply.run();
            // Run a second pass after Capacitor's SystemBars plugin posts its own
            // load/configuration-change bar styling so our persisted theme always wins.
            if (getActivity() != null && getActivity().getWindow() != null) {
                getActivity().getWindow().getDecorView().post(apply);
            }
        });
    }
}
