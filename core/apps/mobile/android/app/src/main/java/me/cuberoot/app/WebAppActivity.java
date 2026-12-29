package me.cuberoot.app;

import android.app.DownloadManager;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.os.Environment;
import android.util.Log;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.URLUtil;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.TextView;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import androidx.core.splashscreen.SplashScreen;
import androidx.activity.BackEventCompat;
import androidx.activity.OnBackPressedCallback;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public class WebAppActivity extends BridgeActivity {
    private BackPreviewPlugin backPreview;
    private View customView;
    private FrameLayout customContainer;
    private WebChromeClient.CustomViewCallback customCallback;
    private OnBackPressedCallback customBack;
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
        installWebExtras();
    }

    /** Capacitor's client dismisses HTML5 fullscreen video at once. Wrap it, keep everything else. */
    private final class FullscreenChromeClient extends BridgeWebChromeClient {
        FullscreenChromeClient(Bridge bridge) { super(bridge); }

        @Override public void onShowCustomView(View view, WebChromeClient.CustomViewCallback callback) {
            if (customView != null) { callback.onCustomViewHidden(); return; }
            customView = view;
            customCallback = callback;
            ViewGroup decor = (ViewGroup) getWindow().getDecorView();
            customContainer = new FrameLayout(WebAppActivity.this);
            customContainer.setBackgroundColor(Color.BLACK);
            customContainer.addView(view, new FrameLayout.LayoutParams(-1, -1));
            decor.addView(customContainer, new FrameLayout.LayoutParams(-1, -1));
            WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), decor);
            bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsetsCompat.Type.systemBars());
            if (customBack != null) customBack.setEnabled(true);
        }

        @Override public void onHideCustomView() { hideCustomView(); }
    }

    private void hideCustomView() {
        if (customView == null) return;
        ViewGroup decor = (ViewGroup) getWindow().getDecorView();
        if (customContainer != null) {
            customContainer.removeAllViews();
            decor.removeView(customContainer);
        }
        WebChromeClient.CustomViewCallback callback = customCallback;
        customView = null;
        customContainer = null;
        customCallback = null;
        if (customBack != null) customBack.setEnabled(false);
        if (callback != null) callback.onCustomViewHidden();
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), decor);
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_DEFAULT);
        bars.show(WindowInsetsCompat.Type.systemBars());
        // The viewport plugin owns the navigation bar policy (hidden on tablets).
        var viewport = bridge != null ? bridge.getPlugin("ViewportLayout") : null;
        if (viewport != null && viewport.getInstance() instanceof ViewportLayoutPlugin plugin) plugin.restoreBars();
    }

    private void installWebExtras() {
        if (bridge == null || bridge.getWebView() == null) return;
        WebView web = bridge.getWebView();
        web.setWebChromeClient(new FullscreenChromeClient(bridge));
        // Registered last, so Back leaves fullscreen video before any navigation handler runs.
        customBack = new OnBackPressedCallback(false) {
            @Override public void handleOnBackPressed() { hideCustomView(); }
        };
        getOnBackPressedDispatcher().addCallback(this, customBack);
        web.setDownloadListener((url, userAgent, contentDisposition, mimeType, length) -> download(url, userAgent, contentDisposition, mimeType));
    }

    /** Hand http(s) downloads to the system. blob/data URLs belong to the page and are ignored. */
    private void download(String url, String userAgent, String contentDisposition, String mimeType) {
        Uri uri = url == null ? null : Uri.parse(url);
        String scheme = uri == null ? null : uri.getScheme();
        if (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme)) return;
        try {
            DownloadManager.Request request = new DownloadManager.Request(uri);
            String cookies = CookieManager.getInstance().getCookie(url);
            if (cookies != null) request.addRequestHeader("Cookie", cookies);
            if (userAgent != null) request.addRequestHeader("User-Agent", userAgent);
            if (mimeType != null && !mimeType.isEmpty()) request.setMimeType(mimeType);
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, URLUtil.guessFileName(url, contentDisposition, mimeType));
            DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
            if (manager == null) throw new IllegalStateException("DownloadManager unavailable");
            manager.enqueue(request);
        } catch (RuntimeException error) {
            // Android 9 and older need a storage grant. The browser can still fetch it.
            try { startActivity(new Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
            catch (RuntimeException ignored) { Log.w("CubeRoot", "No handler for download", error); }
        }
    }

    @Override public void onStop() {
        hideCustomView();
        super.onStop();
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
        injectFrameScript(webView, "public/embedded-layout.js");
        injectFrameScript(webView, "public/embedded-downloads.js");
    }

    private void injectFrameScript(WebView webView, String path) {
        try (InputStream asset = getAssets().open(path);
             ByteArrayOutputStream contents = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[4096];
            int size;
            while ((size = asset.read(buffer)) != -1) contents.write(buffer, 0, size);
            String script = new String(contents.toByteArray(), StandardCharsets.UTF_8);
            WebViewCompat.addDocumentStartJavaScript(webView, script, Collections.singleton("https://cuberoot.me"));
        } catch (IOException | RuntimeException error) {
            Log.w("CubeRoot", "Embedded script unavailable: " + path, error);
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
