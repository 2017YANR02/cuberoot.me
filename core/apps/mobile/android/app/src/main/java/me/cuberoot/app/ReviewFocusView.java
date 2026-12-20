package me.cuberoot.app;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;

/** Preview-only feedback. Controls above the TextureView retain their own touch targets. */
final class ReviewFocusView extends View {
    interface Listener {
        void select(float x, float y, boolean hold);
        void expose(int steps);
    }
    private final Listener listener;
    private final float density;
    private final int slop;
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    final RectF picture = new RectF();
    private float x, y, downX, downY, scale = 1;
    private boolean active, locked, tracking, moved, held, dragging;
    private int min, max, steps, initial;
    private ValueAnimator pulse;
    private final Runnable dim = () -> { if (!locked) animate().alpha(.38f).setDuration(350).start(); };
    private final Runnable lock = this::hold;
    private void hold() {
        held = true;
        listener.select(downX, downY, true);
    }

    ReviewFocusView(Context context, Listener listener) {
        super(context);
        this.listener = listener;
        density = getResources().getDisplayMetrics().density;
        slop = ViewConfiguration.get(context).getScaledTouchSlop();
    }

    @Override protected void onDetachedFromWindow() {
        removeCallbacks(lock);
        removeCallbacks(dim);
        super.onDetachedFromWindow();
    }

    void touch(MotionEvent e) {
        int action = e.getActionMasked();
        if (action == MotionEvent.ACTION_DOWN) {
            downX = e.getX(); downY = e.getY();
            initial = steps;
            moved = held = false;
            tracking = picture.contains(downX, downY);
            if (tracking) postDelayed(lock, ViewConfiguration.getLongPressTimeout());
        } else if (tracking && (e.getPointerCount() != 1 || action == MotionEvent.ACTION_CANCEL || action == MotionEvent.ACTION_UP)) {
            tracking = false;
            removeCallbacks(lock);
            if (action == MotionEvent.ACTION_UP && !moved && !held) listener.select(downX, downY, false);
            if (dragging) { dragging = false; invalidate(); postDelayed(dim, 1600); }
        } else if (tracking && action == MotionEvent.ACTION_MOVE) {
            float dy = downY - e.getY();
            if (!moved && Math.hypot(downX - e.getX(), dy) > slop) {
                moved = true;
                removeCallbacks(lock);
                if (active && min < max && Math.abs(dy) > Math.abs(downX - e.getX())) {
                    dragging = true;
                    brighten();
                }
            }
            if (dragging) {
                int value = Math.min(max, Math.max(min, initial + Math.round(dy * (max - min) / (288 * density))));
                if (value != steps) { steps = value; listener.expose(value); }
                invalidate();
            }
        }
    }

    private void brighten() {
        removeCallbacks(dim);
        animate().cancel();
        setAlpha(1);
    }

    void show(float u, float v, int lower, int upper) {
        x = u; y = v;
        min = lower; max = upper; initial = steps = 0;
        active = true; locked = false;
        brighten();
        if (pulse != null) pulse.cancel();
        scale = 1;
        if (ValueAnimator.areAnimatorsEnabled()) {
            pulse = ValueAnimator.ofFloat(1.4f, 1f).setDuration(220);
            pulse.addUpdateListener(a -> { scale = (float)a.getAnimatedValue(); invalidate(); });
            pulse.start();
        }
        invalidate();
        postDelayed(dim, 1600);
    }

    void confirmLock() {
        locked = true;
        brighten();
        announceForAccessibility(getContext().getString(R.string.review_camera_lock));
        invalidate();
    }

    void clear() { active = locked = false; invalidate(); }

    @Override protected void onDraw(Canvas canvas) {
        if (!active) return;
        canvas.scale(density, density);
        float w = getWidth()/density, h = getHeight()/density;
        float cx = Math.max(40, Math.min(w - 40, (picture.left + x * picture.width())/density));
        float cy = Math.max(40, Math.min(h - 40, (picture.top + y * picture.height())/density));
        paint.setColor(0xffffd60a);
        paint.setStrokeWidth(1);
        paint.setStyle(Paint.Style.STROKE);
        canvas.save();
        canvas.translate(cx, cy);
        canvas.scale(scale, scale);
        canvas.drawRect(-38, -38, 38, 38, paint);
        for (int i = 0; i < 4; i++) { canvas.drawLine(0, 38, 0, 33, paint); canvas.rotate(90); }
        canvas.restore();
        paint.setStyle(Paint.Style.FILL);
        if (min < max) {
            float sx = cx + (cx + 72 < w ? 56 : -56);
            float mid = Math.max(78, Math.min(h - 78, cy));
            float sy = mid - 62f * steps / Math.max(1, steps < 0 ? -min : max);
            if (dragging) {
                canvas.drawLine(sx, mid - 76, sx, sy - 14, paint);
                canvas.drawLine(sx, sy + 14, sx, mid + 76, paint);
            }
            canvas.save();
            canvas.translate(sx, sy);
            canvas.drawCircle(0, 0, 5, paint);
            paint.setStrokeWidth(1.5f);
            for (int i = 0; i < 8; i++) { canvas.drawLine(0, 7, 0, 11, paint); canvas.rotate(45); }
            canvas.restore();
        }
        if (locked) {
            String label = getContext().getString(R.string.review_camera_lock);
            paint.setTextSize(13);
            paint.setTextAlign(Paint.Align.CENTER);
            float half = paint.measureText(label)/2 + 8;
            canvas.drawRoundRect(w/2-half, 72, w/2+half, 96, 5, 5, paint);
            paint.setColor(0xff000000);
            canvas.drawText(label, w/2, 84 - (paint.ascent() + paint.descent())/2, paint);
        }
    }
}
