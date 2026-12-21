package me.cuberoot.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.Html;
import android.text.method.LinkMovementMethod;
import android.widget.TextView;
import androidx.core.splashscreen.SplashScreen;

/** Keep the public component used by existing Getui intents. Only start WebView after the local choice. */
public final class MainActivity extends Activity {
    private static final int NOTIFICATIONS = 1;
    // An earlier Getui-only opt-in never grants permission for Huawei Push Kit.
    static final String CONSENT_KEY = BuildConfig.HMS_PUSH ? "consent_hms_v1" : "consent";
    static volatile boolean deferred;

    @Override protected void onCreate(Bundle state) {
        SplashScreen.installSplashScreen(this);
        super.onCreate(state);
        requesting = state != null && state.getBoolean("requesting");
        if (requesting) return;
        var prefs = getSharedPreferences("record_push", MODE_PRIVATE);
        if (BuildConfig.GETUI_APP_ID.isEmpty() || deferred ||
                prefs.getBoolean("stopped", false) || prefs.getBoolean(CONSENT_KEY, false)) {
            openTimer();
            return;
        }
        prompt(this, () -> {
            prefs.edit().putBoolean(CONSENT_KEY, true).apply();
            if (Build.VERSION.SDK_INT >= 33 &&
                    checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requesting = true;
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, NOTIFICATIONS);
            } else openTimer();
        }, this::openTimer);
    }

    private boolean requesting;
    @Override protected void onSaveInstanceState(Bundle state) {
        state.putBoolean("requesting", requesting);
        super.onSaveInstanceState(state);
    }

    @Override public void onRequestPermissionsResult(int code, String[] names, int[] grants) {
        super.onRequestPermissionsResult(code, names, grants);
        if (code == NOTIFICATIONS) openTimer();
    }

    private void openTimer() {
        Intent next = new Intent(this, WebAppActivity.class);
        Uri uri = getIntent().getData();
        if (Intent.ACTION_VIEW.equals(getIntent().getAction()) && uri != null &&
                getPackageName().equals(uri.getScheme()) && isAppLink(uri)) {
            next.setAction(Intent.ACTION_VIEW).setData(uri);
        }
        if (Intent.ACTION_SEND.equals(getIntent().getAction())) uri = getIntent().getParcelableExtra(Intent.EXTRA_STREAM);
        if (uri != null && "content".equals(uri.getScheme()) &&
            (Intent.ACTION_SEND.equals(getIntent().getAction()) || Intent.ACTION_VIEW.equals(getIntent().getAction())) &&
            (getIntent().getFlags() & Intent.FLAG_GRANT_READ_URI_PERMISSION) != 0 &&
            checkUriPermission(uri, android.os.Process.myPid(), android.os.Process.myUid(), Intent.FLAG_GRANT_READ_URI_PERMISSION)
                == PackageManager.PERMISSION_GRANTED) {
            next.setAction("me.cuberoot.IMPORT_TIMER").setData(uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        }
        startActivity(next);
        finish();
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (Intent.ACTION_VIEW.equals(intent.getAction()) || Intent.ACTION_SEND.equals(intent.getAction())) setIntent(intent);
    }

    private static boolean isAppLink(Uri uri) {
        String path = uri.getPath();
        return ("auth".equals(uri.getAuthority()) && "/callback".equals(path))
            || ("notification".equals(uri.getAuthority()) && "/open".equals(path))
            || ("uu-remote".equals(uri.getAuthority()) && ("/bind".equals(path) || "/control".equals(path)));
    }

    static void prompt(Activity activity, Runnable accept, Runnable skip) {
        Runnable later = () -> { deferred = true; skip.run(); };
        String message = activity.getString(R.string.record_push_consent);
        if (BuildConfig.HMS_PUSH) message += "<br><br>" + activity.getString(R.string.record_push_hms_consent);
        AlertDialog dialog = new AlertDialog.Builder(activity)
            .setTitle(R.string.record_push_title)
            .setMessage(Html.fromHtml(message, Html.FROM_HTML_MODE_LEGACY))
            .setPositiveButton(R.string.record_push_enable, (d, which) -> accept.run())
            .setNegativeButton(R.string.record_push_later, (d, which) -> later.run())
            .setOnCancelListener(d -> later.run())
            .show();
        TextView text = dialog.findViewById(android.R.id.message);
        if (text != null) text.setMovementMethod(LinkMovementMethod.getInstance());
    }
}
