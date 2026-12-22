package me.cuberoot.app;

import android.os.Bundle;
import android.os.Build;
import android.util.Log;
import android.view.Gravity;
import android.view.MotionEvent;
import android.webkit.WebView;
import android.widget.TextView;

import androidx.core.splashscreen.SplashScreen;
import androidx.activity.BackEventCompat;
import androidx.activity.OnBackPressedCallback;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import com.getcapacitor.BridgeActivity;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public class WebAppActivity extends BridgeActivity {
    private BackPreviewPlugin backPreview;
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(TimerVideoReviewPlugin.class);
        registerPlugin(TimerPrintPlugin.class);
        registerPlugin(NativeFilesPlugin.class);
        registerPlugin(TimerStoragePlugin.class);
        registerPlugin(ScreenAwakePlugin.class);
        registerPlugin(ViewportLayoutPlugin.class);
        if (Build.VERSION.SDK_INT >= 34) registerPlugin(BackPreviewPlugin.class);
        registerPlugin(RecordPushPlugin.class);
        registerPlugin(SmartCubePickerPlugin.class);
        registerPlugin(SystemAppearancePlugin.class);
        registerPlugin(NativeAuthPlugin.class);
        registerPlugin(DistributionPlugin.class);
        if ("play".equals(BuildConfig.DISTRIBUTION)) registerPlugin(GoogleMembershipPlugin.class);
        super.onCreate(savedInstanceState);
        CubeRootTheme.applyWindowChrome(this, bridge != null ? bridge.getWebView() : null);
    }

    @Override
    protected void load() {
        if (!canInstallMainFrameBridge()) {
            TextView message = new TextView(this);
            int padding = Math.round(24 * getResources().getDisplayMetrics().density);
            message.setGravity(Gravity.CENTER);
            message.setPadding(padding, padding, padding, padding);
            message.setText(R.string.webview_update_required);
            setContentView(message);
            return;
        }
        installEmbeddedLayout();
        super.load();
        CubeRootTheme.applyWindowChrome(this, bridge != null ? bridge.getWebView() : null);
        if (Build.VERSION.SDK_INT >= 34) installBackMotion();
    }

    private void installBackMotion() {
        backPreview = (BackPreviewPlugin) bridge.getPlugin("BackPreview").getInstance();
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {

            @Override public void handleOnBackStarted(BackEventCompat event) {
                backPreview.begin(event.getSwipeEdge() == BackEventCompat.EDGE_RIGHT ? -1 : 1);
            }

            @Override public void handleOnBackProgressed(BackEventCompat event) {
                backPreview.move(event.getProgress());
            }

            @Override public void handleOnBackCancelled() { backPreview.finish(false); }

            @Override public void handleOnBackPressed() {
                backPreview.finish(true);
                // Capacitor retains the final Back action, including hardware buttons.
                setEnabled(false);
                try {
                    getOnBackPressedDispatcher().onBackPressed();
                } finally {
                    setEnabled(true);
                }
            }
        });
    }

    @Override public boolean dispatchTouchEvent(MotionEvent event) {
        if (backPreview != null && event.getActionMasked() == MotionEvent.ACTION_UP) backPreview.scheduleCapture();
        return super.dispatchTouchEvent(event);
    }

    private void installEmbeddedLayout() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) return;
        WebView webView = findViewById(com.getcapacitor.android.R.id.webview);
        try (InputStream asset = getAssets().open("public/embedded-layout.js");
             ByteArrayOutputStream contents = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096];
            int size;
            while ((size = asset.read(buffer)) != -1) contents.write(buffer, 0, size);
            String script = new String(contents.toByteArray(), StandardCharsets.UTF_8);
            WebViewCompat.addDocumentStartJavaScript(webView, script, Collections.singleton("https://cuberoot.me"));
        } catch (IOException | RuntimeException error) {
            Log.w("CubeRoot", "Embedded layout unavailable", error);
        }
    }

    private boolean canInstallMainFrameBridge() {
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return false;
        WebView webView = findViewById(com.getcapacitor.android.R.id.webview);
        try {
            WebViewCompat.addWebMessageListener(
                webView,
                "cuberootBridgeProbe",
                Collections.singleton("https://localhost"),
                (view, message, sourceOrigin, isMainFrame, replyProxy) -> {}
            );
            WebViewCompat.removeWebMessageListener(webView, "cuberootBridgeProbe");
            return true;
        } catch (RuntimeException error) {
            return false;
        }
    }
}
