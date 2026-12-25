package me.cuberoot.app;

import android.animation.ValueAnimator;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.drawable.Drawable;
import android.os.Handler;
import android.os.Looper;
import android.util.LruCache;
import android.view.PixelCopy;
import android.view.animation.DecelerateInterpolator;
import android.webkit.WebView;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BackPreview")
public class BackPreviewPlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private final LruCache<String, Bitmap> frames = new LruCache<>(32 * 1024 * 1024) {
        @Override protected int sizeOf(String key, Bitmap image) { return image.getAllocationByteCount(); }
    };
    private String scope, page, parent;
    private boolean cacheable, dragging, committing;
    private int generation, direction;
    private float progress;
    private final RectF content = new RectF(0, 0, 1, 1);
    private Pages overlay;
    private ValueAnimator settle;
    private final Runnable captureRestingPage = () -> capture(false);

    @Override public void load() {
        getActivity().runOnUiThread(() -> getBridge().getWebView().addOnLayoutChangeListener(
            (view, left, top, right, bottom, oldLeft, oldTop, oldRight, oldBottom) -> {
                if (right - left != oldRight - oldLeft || bottom - top != oldBottom - oldTop) {
                    clear();
                    scheduleCapture();
                }
            }));
    }

    @PluginMethod public void update(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            String next = call.getString("page", "");
            String nextScope = call.getString("scope", "");
            if (!nextScope.equals(scope)) clear();
            if (!next.equals(page)) {
                generation++;
                if (!committing) reset();
            }
            page = next;
            scope = nextScope;
            parent = call.getString("parent");
            cacheable = call.getBoolean("cacheable", false);
            content.set(call.getFloat("left", 0f), 0, call.getFloat("right", 1f), call.getFloat("bottom", 1f));
            scheduleCapture();
            call.resolve();
        });
    }

    void scheduleCapture() {
        main.removeCallbacks(captureRestingPage);
        // Non-cacheable pages (and a solve in progress, when the host says so) never need a frame.
        if (!cacheable) return;
        main.postDelayed(captureRestingPage, 300);
    }

    // Capture on the application's window so hardware-rendered cross-origin
    // WebViews are included. No bitmap is allocated during progress callbacks.
    private void capture(boolean forGesture) {
        WebView web = getBridge().getWebView();
        if (page == null || !web.isShown() || web.getWidth() < 1 || web.getHeight() < 1
            || overlay != null || (!forGesture && (!cacheable || dragging))) return;
        int serial = generation;
        String key = page;
        int[] point = new int[2];
        web.getLocationInWindow(point);
        int w = web.getWidth(), h = web.getHeight();
        float scale = (float)Math.min(1, Math.sqrt(1800000d / ((double) w * h)));
        Bitmap frame = Bitmap.createBitmap(Math.max(1, Math.round(w * scale)),
            Math.max(1, Math.round(h * scale)), Bitmap.Config.ARGB_8888);
        try {
            PixelCopy.request(getActivity().getWindow(), new Rect(point[0], point[1], point[0] + w, point[1] + h),
                frame, result -> {
                    if (result != PixelCopy.SUCCESS || serial != generation) return;
                    if (forGesture) {
                        if (dragging && overlay == null && parent != null) show(frame, frames.get(parent));
                    } else if (cacheable && !dragging) frames.put(key, frame);
                }, main);
        } catch (IllegalArgumentException ignored) {
            // An activity being detached no longer has a surface to copy.
        }
    }

    void begin(int sign) {
        generation++;
        reset();
        if (parent == null || frames.get(parent) == null || !ValueAnimator.areAnimatorsEnabled()) return;
        dragging = true;
        direction = sign;
        progress = 0;
        capture(true);
    }

    private void show(Bitmap front, Bitmap back) {
        if (back == null) return;
        WebView web = getBridge().getWebView();
        overlay = new Pages(front, back, content, direction);
        overlay.setBounds(0, 0, web.getWidth(), web.getHeight());
        web.getOverlay().add(overlay);
        move(progress);
    }

    void move(float value) {
        progress = Math.max(0, Math.min(1, value));
        if (overlay != null) {
            overlay.progress = progress;
            overlay.invalidateSelf();
        }
    }

    void finish(boolean commit) {
        dragging = false;
        if (overlay == null) return;
        committing = commit;
        float target = commit ? 1 : 0;
        settle = ValueAnimator.ofFloat(progress, target);
        settle.setDuration((long)(120 + 120 * Math.abs(target - progress)));
        settle.setInterpolator(new DecelerateInterpolator());
        settle.addUpdateListener(animation -> move((float)animation.getAnimatedValue()));
        final Pages outgoing = overlay;
        settle.addListener(new android.animation.AnimatorListenerAdapter() {
            @Override public void onAnimationEnd(android.animation.Animator animation) {
                if (overlay == outgoing) {
                    // Give the destination's WebView a draw after the system Back.
                    main.postDelayed(() -> { if (overlay == outgoing) reset(); }, commit ? 55 : 0);
                }
            }
        });
        settle.start();
    }

    private void reset() {
        dragging = false;
        committing = false;
        if (overlay != null) getBridge().getWebView().getOverlay().remove(overlay);
        overlay = null;
        if (settle != null) { settle.cancel(); settle = null; }
    }

    void clear() {
        generation++;
        main.removeCallbacks(captureRestingPage);
        reset();
        frames.evictAll();
    }

    @Override protected void handleOnPause() { getActivity().runOnUiThread(this::clear); }
    @Override protected void handleOnResume() { getActivity().runOnUiThread(this::scheduleCapture); }
    @Override protected void handleOnDestroy() { getActivity().runOnUiThread(this::clear); }

    private static final class Pages extends Drawable {
        private final Bitmap front, back;
        private final RectF clip;
        private final int direction;
        private final Paint paint = new Paint(Paint.FILTER_BITMAP_FLAG);
        float progress;

        Pages(Bitmap front, Bitmap back, RectF clip, int direction) {
            this.front = front;
            this.back = back;
            this.clip = new RectF(clip);
            this.direction = direction;
        }

        @Override public void draw(Canvas canvas) {
            Rect box = getBounds();
            int w = box.width(), h = box.height();
            int saved = canvas.save();
            canvas.clipRect(w * clip.left, h * clip.top, w * clip.right, h * clip.bottom);
            float span = direction * w * clip.width();
            float previousX = (progress - 1) * span * .28f;
            canvas.translate(previousX, 0);
            canvas.drawBitmap(back, null, box, paint);
            canvas.translate(progress * span - previousX, 0);
            canvas.drawBitmap(front, null, box, paint);
            canvas.restoreToCount(saved);
        }

        @Override public void setAlpha(int alpha) { paint.setAlpha(alpha); }
        @Override public void setColorFilter(ColorFilter filter) { paint.setColorFilter(filter); }
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }
}
