package me.cuberoot.app;

import android.animation.ValueAnimator;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Dialog;
import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.graphics.Matrix;
import android.graphics.SurfaceTexture;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Range;
import android.util.Size;
import android.view.Gravity;
import android.view.Surface;
import android.view.TextureView;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.ImageView;
import java.io.File;
import java.util.Arrays;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicBoolean;

/** The platform viewfinder owns the camera only while its dialog is visible. */
final class ReviewCaptureCamera implements TextureView.SurfaceTextureListener {
    interface Completion { void finish(File movie, Exception error, boolean started); }
    private final Activity activity;
    private final File file;
    private final boolean audio;
    private final ReviewEngine.Preparation preparation;
    private final Executor reviews;
    private final ReviewCaptureFits fits;
    private final Completion completion;
    private final AtomicBoolean finished = new AtomicBoolean();
    private final HandlerThread cameraThread = new HandlerThread("review-camera");
    private final Handler handler;
    private Dialog dialog;
    private TextureView view;
    private ImageButton shutter;
    private final GradientDrawable shutterMark = new GradientDrawable();
    private CameraDevice camera;
    private CameraCaptureSession session;
    private Surface preview;
    private SurfaceTexture texture;
    private ReviewMovieWriter writer;
    private volatile Size size;
    private int rotation, displayRotation;
    private Range<Integer> frameRate;
    private boolean continuousFocus, recording, opening;
    private boolean ownsDetachedTexture;

    ReviewCaptureCamera(Activity activity, File file, boolean audio, ReviewEngine.Preparation preparation,
                        Executor reviews, ReviewCaptureFits fits, Completion completion) {
        this.activity = activity; this.file = file; this.audio = audio; this.preparation = preparation;
        this.reviews = reviews; this.fits = fits; this.completion = completion;
        cameraThread.start();
        handler = new Handler(cameraThread.getLooper());
    }

    void show() {
        dialog = new Dialog(activity, android.R.style.Theme_Material_NoActionBar_Fullscreen);
        FrameLayout root = new FrameLayout(activity);
        root.setBackgroundColor(Color.BLACK);
        view = new TextureView(activity);
        root.addView(view, new FrameLayout.LayoutParams(-1, -1));
        shutter = new ImageButton(activity);
        GradientDrawable rim = new GradientDrawable();
        rim.setShape(GradientDrawable.OVAL);
        rim.setColor(0xe8252525);
        rim.setStroke(dp(2), 0x52ffffff);
        shutter.setBackground(new RippleDrawable(ColorStateList.valueOf(0x24ffffff), rim, null));
        shutter.setImageTintList(null);
        shutter.setScaleType(ImageView.ScaleType.FIT_XY);
        shutterMark.setColor(0xffff383d);
        shutter.setImageDrawable(shutterMark);
        shutter.setContentDescription(activity.getString(R.string.review_camera_record));
        setShutterShape(0);
        shutter.setEnabled(false);
        shutter.setOnClickListener(v -> { shutter.setEnabled(false); handler.post(this::toggle); });
        int pad = dp(20);
        FrameLayout.LayoutParams bottom = new FrameLayout.LayoutParams(dp(80), dp(80), Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        bottom.bottomMargin = pad;
        root.addView(shutter, bottom);
        Button cancel = new Button(activity);
        cancel.setText(android.R.string.cancel);
        cancel.setOnClickListener(v -> cancel());
        FrameLayout.LayoutParams top = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START);
        top.topMargin = pad; top.setMarginStart(pad);
        root.addView(cancel, top);
        view.setSurfaceTextureListener(this);
        dialog.setContentView(root);
        dialog.setOnCancelListener(d -> cancel());
        dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        dialog.show();
        dialog.getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
    }

    private int dp(float value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }

    // Same geometry as the Web viewfinder and the iOS capture control.
    private void setShutterShape(float progress) {
        int inset = dp(6 + (23 - 6) * progress);
        shutter.setPadding(inset, inset, inset, inset);
        shutterMark.setCornerRadius(dp(34 + (5.5f - 34) * progress));
    }

    private void showStopButton() {
        shutter.setContentDescription(activity.getString(R.string.review_camera_stop));
        shutter.setEnabled(true);
        if (!ValueAnimator.areAnimatorsEnabled()) {
            setShutterShape(1);
            return;
        }
        ValueAnimator transition = ValueAnimator.ofFloat(0, 1);
        transition.setDuration(200);
        transition.addUpdateListener(animation -> setShutterShape((float)animation.getAnimatedValue()));
        transition.start();
    }

    void cancel() { handler.post(() -> finish(false, null)); }
    @Override public void onSurfaceTextureAvailable(SurfaceTexture value, int w, int h) {
        displayRotation = activity.getWindowManager().getDefaultDisplay().getRotation();
        handler.post(() -> open(value));
    }
    @Override public void onSurfaceTextureSizeChanged(SurfaceTexture value, int w, int h) { layoutPreview(); }
    @Override public void onSurfaceTextureUpdated(SurfaceTexture value) {}
    @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture value) {
        if (finished.get()) return true;
        ownsDetachedTexture = true;
        cancel();
        // The camera thread releases this texture after closing the session.
        return false;
    }

    private void layoutPreview() {
        Size stream = size;
        if (stream == null || view.getWidth() == 0 || view.getHeight() == 0) return;
        int w = view.getWidth(), h = view.getHeight();
        boolean quarter = rotation % 180 != 0;
        float aspect = quarter ? (float)stream.getHeight()/stream.getWidth() : (float)stream.getWidth()/stream.getHeight();
        float fitW = Math.min(w, h * aspect), fitH = fitW / aspect;
        Matrix matrix = new Matrix();
        // TextureView applies the sensor transform in portrait. Compensate display rotation on resize.
        int turn = displayRotation == Surface.ROTATION_270 ? 90 : -displayRotation * 90;
        matrix.setRotate(turn, w / 2f, h / 2f);
        boolean sideways = displayRotation % 2 == 1;
        matrix.postScale(fitW / (sideways ? h : w), fitH / (sideways ? w : h), w / 2f, h / 2f);
        view.setTransform(matrix);
    }

    @SuppressLint("MissingPermission")
    private void open(SurfaceTexture value) {
        if (finished.get()) return;
        texture = value;
        try {
            CameraManager manager = (CameraManager)activity.getSystemService(Context.CAMERA_SERVICE);
            String selected = null;
            for (String id : manager.getCameraIdList()) {
                Integer facing = manager.getCameraCharacteristics(id).get(CameraCharacteristics.LENS_FACING);
                if (selected == null) selected = id;
                if (facing != null && facing == CameraCharacteristics.LENS_FACING_BACK) { selected = id; break; }
            }
            if (selected == null) throw new IllegalStateException("Camera unavailable");
            CameraCharacteristics c = manager.getCameraCharacteristics(selected);
            StreamConfigurationMap map = c.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
            Size[] previews = map.getOutputSizes(SurfaceTexture.class), movies = map.getOutputSizes(MediaRecorder.class);
            long best = Long.MAX_VALUE;
            for (Size candidate : movies) {
                if (!Arrays.asList(previews).contains(candidate) || candidate.getWidth() % 2 != 0 || candidate.getHeight() % 2 != 0) continue;
                long distance = Math.abs(candidate.getWidth() - 1280L) + Math.abs(candidate.getHeight() - 720L);
                if (distance < best) { size = candidate; best = distance; }
            }
            if (size == null) throw new IllegalStateException("Video size unavailable");
            int degrees = displayRotation * 90;
            boolean front = Integer.valueOf(CameraCharacteristics.LENS_FACING_FRONT).equals(c.get(CameraCharacteristics.LENS_FACING));
            rotation = (c.get(CameraCharacteristics.SENSOR_ORIENTATION) + (front ? degrees : -degrees) + 360) % 360;
            Range<Integer>[] rates = c.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES);
            if (rates != null) for (Range<Integer> rate : rates) {
                if (rate.getUpper() <= 30 && (frameRate == null || rate.getUpper() > frameRate.getUpper()
                    || rate.getUpper().equals(frameRate.getUpper()) && rate.getLower() > frameRate.getLower())) frameRate = rate;
            }
            int[] modes = c.get(CameraCharacteristics.CONTROL_AF_AVAILABLE_MODES);
            if (modes != null) for (int mode : modes) if (mode == CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_VIDEO) continuousFocus = true;
            texture.setDefaultBufferSize(size.getWidth(), size.getHeight());
            preview = new Surface(texture);
            writer = new ReviewMovieWriter(file, size, rotation, audio, activity.getAssets(), preparation, reviews, fits);
            activity.runOnUiThread(this::layoutPreview);
            opening = true;
            manager.openCamera(selected, new CameraDevice.StateCallback() {
                @Override public void onOpened(CameraDevice device) {
                    opening = false;
                    if (finished.get()) { device.close(); cameraThread.quitSafely(); return; }
                    camera = device;
                    try {
                        camera.createCaptureSession(Arrays.asList(preview, writer.input()), new CameraCaptureSession.StateCallback() {
                            @Override public void onConfigured(CameraCaptureSession configured) {
                                if (finished.get()) { configured.close(); return; }
                                session = configured;
                                try { repeat(false); activity.runOnUiThread(() -> shutter.setEnabled(true)); }
                                catch (Exception e) { finish(false, e); }
                            }
                            @Override public void onConfigureFailed(CameraCaptureSession ignored) { finish(false, new IllegalStateException("Camera configuration failed")); }
                        }, handler);
                    } catch (Exception e) { finish(false, e); }
                }
                @Override public void onDisconnected(CameraDevice device) { opening = false; device.close(); finish(false, new IllegalStateException("Camera disconnected")); cameraThread.quitSafely(); }
                @Override public void onError(CameraDevice device, int error) { opening = false; device.close(); finish(false, new IllegalStateException("Camera error " + error)); cameraThread.quitSafely(); }
            }, handler);
        } catch (Exception e) { opening = false; finish(false, e); }
    }

    private void repeat(boolean record) throws Exception {
        CaptureRequest.Builder request = camera.createCaptureRequest(record ? CameraDevice.TEMPLATE_RECORD : CameraDevice.TEMPLATE_PREVIEW);
        request.addTarget(preview);
        if (record) request.addTarget(writer.input());
        if (frameRate != null) request.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, frameRate);
        if (continuousFocus) request.set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_VIDEO);
        session.setRepeatingRequest(request.build(), null, handler);
    }
    private void toggle() {
        if (finished.get() || session == null) return;
        if (recording) { finish(true, null); return; }
        try {
            writer.start();
            repeat(true);
            recording = true;
            activity.runOnUiThread(this::showStopButton);
        } catch (Exception e) { finish(false, e); }
    }
    private void finish(boolean keep, Exception problem) {
        if (!finished.compareAndSet(false, true)) return;
        if (session != null) session.close();
        if (camera != null) camera.close();
        try { if (writer != null) writer.finish(); }
        catch (Exception e) { if (keep) problem = e; }
        if (preview != null) preview.release();
        boolean saved = keep && problem == null;
        if (!saved) file.delete();
        Exception error = problem;
        activity.runOnUiThread(() -> {
            if (dialog != null && dialog.isShowing()) dialog.dismiss();
            if (ownsDetachedTexture && texture != null) texture.release();
            completion.finish(saved ? file : null, error, recording);
        });
        if (!opening) cameraThread.quitSafely();
    }
}
