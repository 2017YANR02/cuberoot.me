package me.cuberoot.app;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;

/** Installed sign-in and system code autofill. */
@CapacitorPlugin(name = "NativeAuth")
public class NativeAuthPlugin extends Plugin {
    private final OneTimeCodeInput codeInput = new OneTimeCodeInput();

    private boolean listeningForNavigation;

    @PluginMethod
    public void syncCodeInput(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.unavailable();
            return;
        }
        activity.runOnUiThread(() -> {
            // Capacitor replaces its initial listener list after plugin load().
            if (!listeningForNavigation) {
                bridge.addWebViewListener(codeInput);
                listeningForNavigation = true;
            }
            if (activity.isDestroyed() || !codeInput.sync(activity, bridge.getWebView(),
                    call.getInt("id", 0), call.getObject("bounds"))) {
                call.unavailable();
                return;
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void signInWithSocial(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || activity.isDestroyed()) {
            call.reject("UNAVAILABLE", "UNAVAILABLE");
            return;
        }
        activity.runOnUiThread(() -> SocialCallback.start(activity, call));
    }

    private static final long CANCEL_GRACE_MS = 1200;
    private final Handler main = new Handler(Looper.getMainLooper());
    private Runnable pendingCancel;
    private boolean leftForSocial;

    private void clearPendingCancel() {
        if (pendingCancel != null) {
            main.removeCallbacks(pendingCancel);
            pendingCancel = null;
        }
    }

    @Override protected void handleOnPause() {
        clearPendingCancel();
        if (SocialCallback.pendingCall() != null) leftForSocial = true;
        super.handleOnPause();
    }

    @Override protected void handleOnDestroy() {
        clearPendingCancel();
        leftForSocial = false;
        bridge.removeWebViewListener(codeInput);
        codeInput.close();
        super.handleOnDestroy();
    }

    /**
     * Back or Recents from WeChat/Douyin delivers no callback, which would leave the request
     * pending for two minutes and answer BUSY to retries. Only arm the grace timer after this
     * activity actually paused for the social app, and cancel it immediately if paused again.
     */
    @Override protected void handleOnResume() {
        super.handleOnResume();
        clearPendingCancel();
        PluginCall waiting = SocialCallback.pendingCall();
        if (!leftForSocial || waiting == null) {
            leftForSocial = false;
            return;
        }
        leftForSocial = false;
        Runnable cancel = () -> {
            pendingCancel = null;
            SocialCallback.cancelIfPending(waiting);
        };
        pendingCancel = cancel;
        main.postDelayed(cancel, CANCEL_GRACE_MS);
    }

    private static final String TAG = "NativeAuth";
    private final AtomicBoolean inFlight = new AtomicBoolean(false);

    private static boolean isGenuineUserCancellation(@NonNull GetCredentialException error) {
        if (!(error instanceof GetCredentialCancellationException)) return false;
        String message = error.getMessage();
        if (message == null || message.trim().isEmpty()) return true;
        String lower = message.toLowerCase(Locale.ROOT);
        // GMS / Credential Manager sometimes wraps config or server failures (e.g. missing SHA-1 / 28444)
        // in GetCredentialCancellationException; fall back to browser sign-in instead of failing silently.
        return !lower.contains("28444")
            && !lower.contains("28436")
            && !lower.contains("[16]")
            && !lower.contains("developer console")
            && !lower.contains("reauth")
            && !lower.contains("caller")
            && !lower.contains("configuration")
            && !lower.contains("network")
            && !lower.contains("cannot find")
            && !lower.contains("failed to launch");
    }

    @PluginMethod
    public void signInWithGoogle(PluginCall call) {
        Activity activity = getActivity();
        String serverClientId = call.getString("serverClientId", "");
        String nonce = call.getString("nonce", "");
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) {
            call.reject("Activity unavailable", "UNAVAILABLE");
            return;
        }
        if (serverClientId == null || serverClientId.trim().isEmpty() || nonce == null || nonce.trim().length() < 32) {
            call.reject("Invalid Google sign-in arguments", "INVALID_ARGUMENT");
            return;
        }
        if (!inFlight.compareAndSet(false, true)) {
            call.reject("Sign-in already in progress", "BUSY");
            return;
        }

        GetSignInWithGoogleOption googleOption = new GetSignInWithGoogleOption.Builder(serverClientId.trim())
            .setNonce(nonce.trim())
            .build();
        GetCredentialRequest request = new GetCredentialRequest.Builder()
            .addCredentialOption(googleOption)
            .build();

        try {
            CredentialManager manager = CredentialManager.create(activity);
            manager.getCredentialAsync(
                activity,
                request,
                null,
                ContextCompat.getMainExecutor(activity),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(@NonNull GetCredentialResponse response) {
                        inFlight.set(false);
                        Credential credential = response.getCredential();
                        if (credential instanceof CustomCredential
                            && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(credential.getType())) {
                            try {
                                GoogleIdTokenCredential google = GoogleIdTokenCredential.createFrom(credential.getData());
                                String idToken = google.getIdToken();
                                if (idToken == null || idToken.isEmpty()) {
                                    Log.w(TAG, "Google sign-in returned empty ID token");
                                    call.reject("Empty Google ID token", "UNAVAILABLE");
                                    return;
                                }
                                JSObject result = new JSObject();
                                result.put("idToken", idToken);
                                call.resolve(result);
                                return;
                            } catch (Exception error) {
                                Log.w(TAG, "Failed to parse Google ID token credential: " + error.getClass().getSimpleName());
                                call.reject("Invalid Google credential", "UNAVAILABLE");
                                return;
                            }
                        }
                        Log.w(TAG, "Unexpected credential type: " + credential.getType());
                        call.reject("Unexpected credential type", "UNAVAILABLE");
                    }

                    @Override
                    public void onError(@NonNull GetCredentialException error) {
                        inFlight.set(false);
                        Log.w(TAG, "Google sign-in error: " + error.getClass().getSimpleName()
                            + " type=" + error.getType() + " message=" + error.getMessage());
                        if (isGenuineUserCancellation(error)) {
                            JSObject result = new JSObject();
                            result.put("cancelled", true);
                            call.resolve(result);
                            return;
                        }
                        call.reject(error.getMessage() != null ? error.getMessage() : "Google sign-in unavailable", "UNAVAILABLE");
                    }
                }
            );
        } catch (RuntimeException error) {
            inFlight.set(false);
            Log.w(TAG, "CredentialManager invocation failed: " + error.getClass().getSimpleName() + " " + error.getMessage());
            call.reject(error.getMessage() != null ? error.getMessage() : "Google sign-in unavailable", "UNAVAILABLE");
        }
    }
}
