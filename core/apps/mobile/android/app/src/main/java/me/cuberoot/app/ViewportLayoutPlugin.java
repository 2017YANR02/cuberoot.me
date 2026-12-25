package me.cuberoot.app;

import android.content.res.Configuration;
import android.graphics.Rect;
import android.view.View;
import android.view.Window;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.util.Consumer;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import androidx.window.java.layout.WindowInfoTrackerCallbackAdapter;
import androidx.window.layout.DisplayFeature;
import androidx.window.layout.FoldingFeature;
import androidx.window.layout.WindowInfoTracker;
import androidx.window.layout.WindowLayoutInfo;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "ViewportLayout")
public final class ViewportLayoutPlugin extends Plugin {
    private WindowInfoTrackerCallbackAdapter tracker;
    private final Consumer<WindowLayoutInfo> onFold = this::updateFold;
    private final List<Rect> hinges = new ArrayList<>(2);
    private boolean hidingNavigation;
    private String lastLayout;

    @Override public void load() {
        Window window = getActivity().getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        View decor = window.getDecorView();
        // One owner for all four edges. Pass only the remainder to WebView, so
        // env() cannot add a second inset when the taskbar or keyboard changes.
        ViewCompat.setOnApplyWindowInsetsListener(decor, (view, insets) -> {
            Insets safe = insets.getInsets(WindowInsetsCompat.Type.systemBars()
                | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            return insets.inset(safe.left, safe.top, safe.right, safe.bottom);
        });
        getActivity().addOnMultiWindowModeChangedListener(mode -> fitWindow(false));
        tracker = new WindowInfoTrackerCallbackAdapter(WindowInfoTracker.getOrCreate(getActivity()));
        getBridge().getWebView().addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> publish());
    }

    @Override protected void handleOnStart() {
        tracker.addWindowLayoutInfoListener(getActivity(), ContextCompat.getMainExecutor(getActivity()), onFold);
    }

    @Override protected void handleOnStop() {
        tracker.removeWindowLayoutInfoListener(onFold);
    }

    @Override protected void handleOnResume() {
        // Capacitor posts its initial bar visibility on the main queue.
        getBridge().executeOnMainThread(() -> {
            if (!getActivity().isDestroyed()) fitWindow(true);
        });
    }
    @Override protected void handleOnConfigurationChanged(Configuration config) { fitWindow(false); }

    private void updateFold(WindowLayoutInfo info) {
        hinges.clear();
        for (DisplayFeature feature : info.getDisplayFeatures()) {
            if (!(feature instanceof FoldingFeature fold)) continue;
            if (!fold.isSeparating()) continue;
            // A three-panel screen can report two zero-width separating lines.
            Rect rect = fold.getBounds();
            if (!hinges.contains(rect)) hinges.add(new Rect(rect));
        }
        fitWindow(false);
    }

    private boolean expanded() {
        // A folding feature alone does not make a tablet: a Z Flip is a narrow phone.
        return getActivity().getResources().getConfiguration().smallestScreenWidthDp >= 600;
    }

    /** Re-assert the navigation bar policy after something else (fullscreen video) changed the bars. */
    void restoreBars() {
        if (getActivity() != null && !getActivity().isDestroyed()) fitWindow(true);
    }

    private void fitWindow(boolean resumed) {
        Window window = getActivity().getWindow();
        View decor = window.getDecorView();
        boolean hide = expanded() && !getActivity().isInMultiWindowMode();
        if (hide != hidingNavigation || (resumed && hide)) {
            WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(window, decor);
            if (hide) {
                bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsetsCompat.Type.navigationBars());
            } else {
                bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_DEFAULT);
                bars.show(WindowInsetsCompat.Type.navigationBars());
            }
            hidingNavigation = hide;
        }
        ViewCompat.requestApplyInsets(decor);
        publish();
    }

    private JSObject layout() {
        View web = getBridge().getWebView();
        JSObject result = new JSObject();
        result.put("width", web.getWidth());
        result.put("height", web.getHeight());
        result.put("expanded", expanded());
        if (!hinges.isEmpty()) {
            // WindowManager reports window pixels. A crease can be a zero-width line.
            int[] origin = new int[2];
            web.getLocationInWindow(origin);
            for (int i = 0; i < hinges.size(); i++) {
                Rect rect = hinges.get(i);
                JSObject hinge = new JSObject();
                hinge.put("x", rect.left - origin[0]);
                hinge.put("y", rect.top - origin[1]);
                hinge.put("width", rect.width());
                hinge.put("height", rect.height());
                result.put(i == 0 ? "hinge" : "secondHinge", hinge);
            }
        }
        return result;
    }

    private void publish() {
        JSObject value = layout();
        String key = value.toString();
        if (key.equals(lastLayout)) return;
        lastLayout = key;
        notifyListeners("layoutChanged", value);
    }

    @PluginMethod public void getLayout(PluginCall call) {
        getActivity().runOnUiThread(() -> call.resolve(layout()));
    }
}
