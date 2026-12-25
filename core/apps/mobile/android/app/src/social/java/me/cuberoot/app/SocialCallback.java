package me.cuberoot.app;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;

import com.bytedance.sdk.open.aweme.authorize.model.Authorization;
import com.bytedance.sdk.open.aweme.common.handler.IApiEventHandler;
import com.bytedance.sdk.open.aweme.common.model.BaseReq;
import com.bytedance.sdk.open.aweme.common.model.BaseResp;
import com.bytedance.sdk.open.douyin.DouYinOpenApiFactory;
import com.bytedance.sdk.open.douyin.DouYinOpenConfig;
import com.bytedance.sdk.open.douyin.api.DouYinOpenApi;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.tencent.mm.opensdk.modelmsg.SendAuth;
import com.tencent.mm.opensdk.openapi.IWXAPI;
import com.tencent.mm.opensdk.openapi.IWXAPIEventHandler;
import com.tencent.mm.opensdk.openapi.WXAPIFactory;

/** The two exported aliases deliver only responses for an outstanding SDK request. */
public final class SocialCallback extends Activity implements IWXAPIEventHandler, IApiEventHandler {
    private static PluginCall pending;
    private static boolean callbackArrived;
    private static IWXAPI wx;
    private static DouYinOpenApi dy;
    private static final Handler main = new Handler(Looper.getMainLooper());
    private static final Runnable timeout = () -> complete(null, null, true);

    static void start(Activity host, PluginCall call) {
        if (pending != null) { call.reject("BUSY"); return; }
        String id = call.getString("appId", "");
        String state = call.getString("state", "");
        if (!state.matches("[a-f0-9]{32}") || !id.matches("[a-zA-Z0-9_-]{6,128}")) {
            call.reject("Invalid login request"); return;
        }
        pending = call;
        callbackArrived = false;
        main.postDelayed(timeout, 120000);
        try {
            if ("wechat".equals(call.getString("provider"))) {
                wx = WXAPIFactory.createWXAPI(host.getApplicationContext(), id, true);
                SendAuth.Req req = new SendAuth.Req();
                req.scope = "snsapi_userinfo";
                req.state = state;
                if (wx.isWXAppInstalled() && wx.registerApp(id) && wx.sendReq(req)) return;
            } else if ("douyin".equals(call.getString("provider"))) {
                dy = DouYinOpenApiFactory.create(host, new DouYinOpenConfig(id));
                Authorization.Request req = new Authorization.Request();
                req.scope = "user_info";
                req.state = state;
                req.callerLocalEntry = host.getPackageName() + ".douyinapi.DouYinEntryActivity";
                if (dy.isAppInstalled() && dy.isAppSupportAuthorization() && dy.authorize(req)) return;
            }
        } catch (RuntimeException ignored) { /* browser fallback */ }
        complete(null, null, false);
    }

    static PluginCall pendingCall() { return pending; }

    /** Settle as cancelled only if the same request is still outstanding and no callback arrived. */
    static void cancelIfPending(PluginCall expected) {
        if (expected != null && pending == expected && !callbackArrived) complete(null, null, true);
    }

    private static void complete(String state, String code, boolean cancelled) {
        PluginCall call = pending;
        if (call == null) return;
        if (state != null && !state.equals(call.getString("state"))) return;
        main.removeCallbacks(timeout);
        pending = null;
        callbackArrived = false;
        wx = null;
        dy = null;
        if (cancelled) call.resolve(new JSObject().put("cancelled", true));
        else if (state == null || code == null || code.isEmpty()) call.reject("UNAVAILABLE", "UNAVAILABLE");
        else call.resolve(new JSObject().put("code", code).put("state", state));
    }

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        if (pending != null) callbackArrived = true;
        try {
            if (wx != null) wx.handleIntent(getIntent(), this);
            else if (dy != null) dy.handleIntent(getIntent(), this);
        } catch (RuntimeException ignored) { /* ignore malformed external intents */ }
        finally {
            // If handleIntent did not settle pending, allow a subsequent resume to recover.
            if (pending != null) callbackArrived = false;
            finish();
        }
    }

    @Override public void onResp(com.tencent.mm.opensdk.modelbase.BaseResp resp) {
        if (wx != null && resp instanceof SendAuth.Resp auth) {
            complete(auth.state, auth.code, auth.errCode != 0);
        }
    }
    @Override public void onResp(BaseResp resp) {
        if (dy != null && resp instanceof Authorization.Response auth) {
            complete(auth.state, auth.authCode, auth.errorCode != 0);
        }
    }
    @Override public void onReq(com.tencent.mm.opensdk.modelbase.BaseReq req) {}
    @Override public void onReq(BaseReq req) {}
    @Override public void onErrorIntent(Intent intent) {}
}
