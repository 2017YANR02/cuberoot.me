package me.cuberoot.app;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.Dialog;
import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.graphics.Matrix;
import android.graphics.Rect;
import android.graphics.SurfaceTexture;
import android.hardware.camera2.CameraCaptureSession;
import android.hardware.camera2.CaptureResult;
import android.hardware.camera2.TotalCaptureResult;
import android.hardware.camera2.params.MeteringRectangle;
import android.media.MediaCodec;
import android.media.MediaCodecList;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import android.widget.PopupMenu;
import android.widget.LinearLayout;
import android.widget.Switch;
import android.util.SizeF;
import android.os.Build;
import java.util.TreeSet;
import java.text.NumberFormat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.ArrayList;
import java.util.List;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraDevice;
import android.hardware.camera2.CameraManager;
import android.hardware.camera2.CaptureRequest;
import android.hardware.camera2.params.StreamConfigurationMap;
import android.hardware.display.DisplayManager;
import android.media.MediaActionSound;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.HandlerThread;
import android.util.Range;
import android.util.Size;
import android.view.Display;
import android.view.Gravity;
import android.view.ScaleGestureDetector;
import android.view.Surface;
import android.view.TextureView;
import android.view.ViewGroup;
import android.view.View;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageButton;
import android.widget.ImageView;
import java.io.File;
import java.util.Arrays;
import java.util.Collections;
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
    private final JSONArray presets;
    private final int preferredHeight, preferredRate;
    private Button formatButton;
    int nextFormat = -1;
    boolean openLibrary, useScramble;
    private final JSONObject labels;
    private final boolean scrambleAvailable;
    private LinearLayout zooms;
    private LinearLayout scrambleControl;
    private Button library;
    private ImageView zoomCover;
    private int transition;
    private int revealAfterFrame;
    private float zoom = 1f;
    private Rect zoomSensor;
    private Range<Float> gestureZoomRange = new Range<>(1f, 1f);
    private float shownZoom = 1f;
    private float pinchZoom = 1f;
    private Float queuedPinchZoom;
    private boolean applyingPinchZoom;

    private static final class Choice {
        final int index, fps;
        final Size size;
        final String label;
        final Range<Integer> range;
        Choice(int index, Size size, int fps, String label, Range<Integer> range) {
            this.index = index; this.size = size; this.fps = fps; this.label = label; this.range = range;
        }
    }

    private final AtomicBoolean finished = new AtomicBoolean();
    private final HandlerThread cameraThread = new HandlerThread("review-camera");
    private final Handler handler;
    private Dialog dialog;
    private TextureView view;
    private ReviewFocusView focus;
    private ImageButton shutter;
    int[] stopCenterOnScreen;
    private final MediaActionSound shutterSounds;
    private final GradientDrawable shutterMark = new GradientDrawable();
    private ValueAnimator shutterTransition;
    private float shutterProgress;
    private CameraDevice camera;
    private CameraCaptureSession session;
    private Surface preview;
    private SurfaceTexture texture;
    private ReviewMovieWriter writer;
    private volatile Size size;
    private volatile int rotation, displayRotation, sensorOrientation;
    private volatile boolean sensorReady;
    private Range<Integer> frameRate;
    private boolean continuousFocus, opening;
    private volatile boolean recording;
    long recordingStartedAt;
    private boolean ownsDetachedTexture;
    private DisplayManager displayManager;
    private DisplayManager.DisplayListener displayListener;

    ReviewCaptureCamera(Activity activity, File file, boolean audio, ReviewEngine.Preparation preparation,
                        Executor reviews, ReviewCaptureFits fits, MediaActionSound shutterSounds, JSONArray presets,
                        int preferredHeight, int preferredRate, JSONObject labels, boolean scrambleAvailable, boolean useScramble, Completion completion) {
        this.activity = activity; this.file = file; this.audio = audio; this.preparation = preparation;
        this.reviews = reviews; this.fits = fits; this.completion = completion;
        this.shutterSounds = shutterSounds;
        this.labels = labels; this.scrambleAvailable = scrambleAvailable; this.useScramble = useScramble;
        this.presets = presets; this.preferredHeight = preferredHeight; this.preferredRate = preferredRate;
        cameraThread.start();
        handler = new Handler(cameraThread.getLooper());
    }

    @SuppressLint("ClickableViewAccessibility") // The separate preset buttons are accessible.
    void show() {
        dialog = new Dialog(activity, android.R.style.Theme_Material_NoActionBar_Fullscreen);
        FrameLayout root = new FrameLayout(activity);
        root.setBackgroundColor(Color.BLACK);
        view = new TextureView(activity);
        ScaleGestureDetector pinch = new ScaleGestureDetector(activity, new ScaleGestureDetector.SimpleOnScaleGestureListener() {
            @Override public boolean onScaleBegin(ScaleGestureDetector detector) {
                if (finished.get() || !shutter.isEnabled() || gestureZoomRange.getLower().equals(gestureZoomRange.getUpper())) return false;
                transition++;
                revealAfterFrame = 0;
                zoomCover.animate().cancel();
                zoomCover.setVisibility(View.GONE);
                zoomCover.setImageDrawable(null);
                pinchZoom = applyingPinchZoom ? pinchZoom : shownZoom;
                return true;
            }
            @Override public boolean onScale(ScaleGestureDetector detector) {
                float factor = detector.getScaleFactor();
                if (!Float.isFinite(factor) || factor <= 0) return false;
                pinchZoom = gestureZoomRange.clamp(pinchZoom * factor);
                queuedPinchZoom = pinchZoom;
                applyPinchZoom();
                return true;
            }
        });
        pinch.setQuickScaleEnabled(false);
        pinch.setStylusScaleEnabled(false);
        focus = new ReviewFocusView(activity, new ReviewFocusView.Listener() {
            @Override public void select(float x, float y, boolean hold) {
                float u = (x - focus.picture.left) / focus.picture.width();
                float v = (y - focus.picture.top) / focus.picture.height();
                handler.post(() -> selectPoint(u, v, hold));
            }
            @Override public void expose(int steps) { handler.post(() -> ReviewCaptureCamera.this.expose(steps)); }
        });
        view.setOnTouchListener((target, event) -> {
            pinch.onTouchEvent(event);
            if (!finished.get() && (shutter.isEnabled() || event.getActionMasked() != android.view.MotionEvent.ACTION_DOWN)) {
                focus.touch(event);
            }
            return true;
        });
        root.addView(view, new FrameLayout.LayoutParams(-1, -1));
        zoomCover = new ImageView(activity);
        zoomCover.setScaleType(ImageView.ScaleType.FIT_XY);
        zoomCover.setVisibility(View.GONE);
        root.addView(zoomCover, new FrameLayout.LayoutParams(-1, -1));
        root.addView(focus, new FrameLayout.LayoutParams(-1, -1));
        // The preview stays edge-to-edge; only the controls move inside the system bars and cutout.
        FrameLayout controls = new FrameLayout(activity);
        root.addView(controls, new FrameLayout.LayoutParams(-1, -1));
        ViewCompat.setOnApplyWindowInsetsListener(controls, (target, windowInsets) -> {
            Insets safe = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            target.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            refreshDisplayRotation();
            return windowInsets;
        });
        shutter = new ImageButton(activity);
        shutter.setBackgroundResource(R.drawable.review_shutter_glass);
        shutter.setImageTintList(null);
        shutter.setScaleType(ImageView.ScaleType.FIT_XY);
        shutterMark.setColor(0xffff383d);
        shutter.setImageDrawable(shutterMark);
        shutter.setContentDescription(activity.getString(R.string.review_camera_record));
        setShutterShape(0);
        shutter.setEnabled(false);
        shutter.setOnClickListener(v -> {
            if (recording) {
                stopCenterOnScreen = new int[2];
                shutter.getLocationOnScreen(stopCenterOnScreen);
                stopCenterOnScreen[0] += shutter.getWidth() / 2;
                stopCenterOnScreen[1] += shutter.getHeight() / 2;
            }
            int startDisplay = currentDisplayRotation();
            shutter.setEnabled(false);
            formatButton.setVisibility(View.GONE);
            library.setVisibility(View.GONE);
            scrambleControl.setVisibility(View.GONE);
            handler.post(() -> toggle(startDisplay));
        });
        int pad = dp(20);
        FrameLayout.LayoutParams bottom = new FrameLayout.LayoutParams(dp(80), dp(80), Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
        bottom.bottomMargin = pad;
        controls.addView(shutter, bottom);
        Button cancel = new Button(activity);
        cancel.setText(android.R.string.cancel);
        cancel.setOnClickListener(v -> cancel());
        FrameLayout.LayoutParams top = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START);
        top.topMargin = pad; top.setMarginStart(pad);
        controls.addView(cancel, top);
        formatButton = new Button(activity);
        formatButton.setVisibility(View.GONE);
        FrameLayout.LayoutParams formatPosition = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        formatPosition.topMargin = pad;
        controls.addView(formatButton, formatPosition);
        scrambleControl = new LinearLayout(activity);
        scrambleControl.setGravity(Gravity.CENTER);
        android.widget.TextView caption = new android.widget.TextView(activity);
        caption.setText(labels == null ? "" : labels.optString("scramble"));
        caption.setTextColor(Color.WHITE);
        caption.setGravity(Gravity.CENTER);
        caption.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        Switch scrambleSwitch = new Switch(activity);
        scrambleSwitch.setContentDescription(caption.getText());
        caption.setOnClickListener(v -> scrambleSwitch.performClick());
        caption.setEnabled(scrambleAvailable);
        scrambleControl.addView(caption);
        scrambleControl.addView(scrambleSwitch);
        scrambleSwitch.setChecked(useScramble && scrambleAvailable);
        scrambleSwitch.setEnabled(scrambleAvailable);
        scrambleSwitch.setOnCheckedChangeListener((button, checked) -> useScramble = checked);
        controls.addView(scrambleControl);
        library = new Button(activity);
        library.setText(labels == null ? "" : labels.optString("library"));
        library.setOnClickListener(button -> { openLibrary = true; cancel(); });
        controls.addView(library);
        zooms = new LinearLayout(activity);
        zooms.setGravity(Gravity.CENTER);
        controls.addView(zooms);
        controls.addOnLayoutChangeListener((v,l,t,r,b,ol,ot,or,ob) -> {
            refreshDisplayRotation();
            if (r-l == or-ol && b-t == ob-ot) return;
            int usableWidth = r - l - controls.getPaddingLeft() - controls.getPaddingRight();
            int usableHeight = b - t - controls.getPaddingTop() - controls.getPaddingBottom();
            boolean side = usableWidth > usableHeight;
            FrameLayout.LayoutParams shutterLayout = new FrameLayout.LayoutParams(dp(80), dp(80),
                side ? Gravity.RIGHT | Gravity.CENTER_VERTICAL : Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL);
            int rightInset = dp(12);
            int available = side ? dp(76) : (usableWidth - dp(80)) / 2 - rightInset - dp(8);
            int labelWidth = (int) Math.ceil(caption.getPaint().measureText(caption.getText().toString()));
            boolean stacked = labelWidth + scrambleSwitch.getMeasuredWidth() + dp(8) > available;
            scrambleControl.setOrientation(stacked ? LinearLayout.VERTICAL : LinearLayout.HORIZONTAL);
            caption.setPadding(0, 0, stacked ? 0 : dp(6), 0);
            int controlHeight = dp(stacked ? 72 : 48);
            FrameLayout.LayoutParams switchLayout = new FrameLayout.LayoutParams(Math.max(1, available), controlHeight,
                Gravity.RIGHT | (side ? Gravity.CENTER_VERTICAL : Gravity.BOTTOM));
            switchLayout.rightMargin = rightInset;
            switchLayout.bottomMargin = side ? 0 : pad + (dp(80) - controlHeight) / 2;
            scrambleControl.setGravity(stacked ? Gravity.CENTER : Gravity.RIGHT | Gravity.CENTER_VERTICAL);
            scrambleControl.setLayoutParams(switchLayout);
            shutterLayout.rightMargin = side ? available + rightInset + dp(8) : 0;
            shutterLayout.bottomMargin = side ? 0 : pad;
            shutter.setLayoutParams(shutterLayout);
            FrameLayout.LayoutParams lensLayout = new FrameLayout.LayoutParams(-2, -2, shutterLayout.gravity);
            lensLayout.rightMargin = side ? shutterLayout.rightMargin + dp(94) : 0;
            lensLayout.bottomMargin = side ? 0 : dp(114);
            zooms.setOrientation(side ? LinearLayout.VERTICAL : LinearLayout.HORIZONTAL);
            zooms.setLayoutParams(lensLayout);
            FrameLayout.LayoutParams albumLayout = new FrameLayout.LayoutParams(-2, dp(48), Gravity.BOTTOM | (side ? Gravity.RIGHT : Gravity.LEFT));
            albumLayout.bottomMargin = pad;
            if (side) albumLayout.rightMargin = pad; else albumLayout.leftMargin = pad;
            library.setLayoutParams(albumLayout);
        });
        displayManager = (DisplayManager) activity.getSystemService(Context.DISPLAY_SERVICE);
        if (displayManager != null) {
            displayListener = new DisplayManager.DisplayListener() {
                @Override public void onDisplayAdded(int displayId) {}
                @Override public void onDisplayRemoved(int displayId) {}
                @Override public void onDisplayChanged(int displayId) {
                    if (!finished.get()) refreshDisplayRotation();
                }
            };
            displayManager.registerDisplayListener(displayListener, new Handler(activity.getMainLooper()));
        }
        view.setSurfaceTextureListener(this);
        dialog.setContentView(root);
        dialog.setOnCancelListener(d -> cancel());
        dialog.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        WindowCompat.setDecorFitsSystemWindows(dialog.getWindow(), false);
        if (Build.VERSION.SDK_INT >= 28) {
            dialog.getWindow().getAttributes().layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        dialog.show();
        ViewCompat.requestApplyInsets(controls);
        dialog.getWindow().setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT);
    }

    private int dp(float value) {
        return Math.round(value * activity.getResources().getDisplayMetrics().density);
    }

    // Same geometry as the Web viewfinder and the iOS capture control.
    private void setShutterShape(float progress) {
        shutterProgress = progress;
        int inset = dp(6 + (23 - 6) * progress);
        shutter.setPadding(inset, inset, inset, inset);
        shutterMark.setCornerRadius(dp(34 + (5.5f - 34) * progress));
    }

    private void showStopButton() {
        if (finished.get()) return;
        shutterSounds.play(MediaActionSound.START_VIDEO_RECORDING);
        shutter.setContentDescription(activity.getString(R.string.review_camera_stop));
        shutter.setEnabled(true);
        animateShutter(1);
    }

    private void animateShutter(float target) {
        if (shutterTransition != null) shutterTransition.cancel();
        if (!ValueAnimator.areAnimatorsEnabled()) {
            setShutterShape(target);
            return;
        }
        shutterTransition = ValueAnimator.ofFloat(shutterProgress, target);
        shutterTransition.setDuration(200);
        shutterTransition.addUpdateListener(animation -> setShutterShape((float)animation.getAnimatedValue()));
        shutterTransition.start();
    }

    private int currentDisplayRotation() {
        Display display = Build.VERSION.SDK_INT >= 30 ? activity.getDisplay() : null;
        if (display == null) display = activity.getWindowManager().getDefaultDisplay();
        return display == null ? Surface.ROTATION_0 : display.getRotation();
    }

    private int computeRotation(int displayRot) {
        int degrees = displayRot * 90;
        return (sensorOrientation + (front ? degrees : -degrees) + 360) % 360;
    }

    private void refreshDisplayRotation() {
        int nextDisplay = currentDisplayRotation();
        displayRotation = nextDisplay;
        if (!recording && sensorReady) {
            rotation = computeRotation(nextDisplay);
        }
        layoutPreview();
    }

    void cancel() { handler.post(() -> finish(false, null, false)); }
    void pause() { handler.post(() -> finish(recording, null, false)); }
    @Override public void onSurfaceTextureAvailable(SurfaceTexture value, int w, int h) {
        displayRotation = currentDisplayRotation();
        handler.post(() -> open(value));
    }
    @Override public void onSurfaceTextureSizeChanged(SurfaceTexture value, int w, int h) { refreshDisplayRotation(); }
    @Override public void onSurfaceTextureUpdated(SurfaceTexture value) {
        if (revealAfterFrame == 0 || transition != revealAfterFrame) return;
        int token = revealAfterFrame;
        revealAfterFrame = 0;
        zoomCover.animate().alpha(0).setDuration(ValueAnimator.areAnimatorsEnabled() ? 160 : 0).withEndAction(() -> {
            if (transition == token) { zoomCover.setVisibility(View.GONE); zoomCover.setImageDrawable(null); }
        }).start();
    }

    private void showZooms(CameraManager manager, CameraCharacteristics cameraInfo) {
        Range<Float> hardwareRange = Build.VERSION.SDK_INT >= 30 ? cameraInfo.get(CameraCharacteristics.CONTROL_ZOOM_RATIO_RANGE) : null;
        Float maximumCrop = cameraInfo.get(CameraCharacteristics.SCALER_AVAILABLE_MAX_DIGITAL_ZOOM);
        if (hardwareRange == null) zoomSensor = cameraInfo.get(CameraCharacteristics.SENSOR_INFO_ACTIVE_ARRAY_SIZE);
        Range<Float> range = hardwareRange != null ? hardwareRange : new Range<>(1f,
            zoomSensor != null && maximumCrop != null ? Math.max(1f, maximumCrop) : 1f);
        zoom = range.clamp(1f);
        if (range.getLower().equals(range.getUpper())) return;
        TreeSet<Float> stops = new TreeSet<>();
        stops.add(range.clamp(1f));
        if (range.getLower() < 1f) stops.add(range.getLower());
        if (range.contains(2f)) stops.add(2f);
        float main = focalRatio(cameraInfo);
        for (String id : Build.VERSION.SDK_INT >= 28 && hardwareRange != null ? cameraInfo.getPhysicalCameraIds() : Collections.<String>emptySet()) {
            try {
                float physical = focalRatio(manager.getCameraCharacteristics(id));
                if (main <= 0 || physical <= 0) continue;
                float factor = Math.round(physical / main * 10f) / 10f;
                if (range.contains(factor) && factor > 1.1f) stops.add(factor);
            } catch (Exception ignored) { /* Some vendors hide physical camera metadata. */ }
        }
        activity.runOnUiThread(() -> {
            gestureZoomRange = range;
            for (float factor : stops) {
                Button button = new Button(activity, null, android.R.attr.borderlessButtonStyle);
                button.setMinWidth(0); button.setMinimumWidth(0); button.setPadding(0,0,0,0);
                button.setTag(factor);
                button.setOnClickListener(v -> changeZoom(factor));
                zooms.addView(button, dp(48), dp(48));
            }
            markZoom(range.clamp(1f));
        });
    }

    private static float focalRatio(CameraCharacteristics c) {
        float[] lenses = c.get(CameraCharacteristics.LENS_INFO_AVAILABLE_FOCAL_LENGTHS);
        SizeF sensor = c.get(CameraCharacteristics.SENSOR_INFO_PHYSICAL_SIZE);
        return lenses == null || lenses.length == 0 || sensor == null || sensor.getWidth() <= 0 ? 0 : lenses[0] / sensor.getWidth();
    }

    private void markZoom(float active) {
        shownZoom = active;
        int selectedIndex = -1;
        float nearest = Float.POSITIVE_INFINITY;
        for (int i = 0; i < zooms.getChildCount(); i++) {
            float distance = Math.abs((float) zooms.getChildAt(i).getTag() - active);
            if (distance < nearest) { nearest = distance; selectedIndex = i; }
        }
        NumberFormat format = NumberFormat.getNumberInstance();
        format.setMaximumFractionDigits(1);
        for (int i = 0; i < zooms.getChildCount(); i++) {
            Button button = (Button)zooms.getChildAt(i);
            float factor = (float)button.getTag();
            String title = format.format(factor);
            boolean selected = i == selectedIndex;
            button.setSelected(selected);
            button.setTextColor(selected ? Color.YELLOW : Color.WHITE);
            button.setContentDescription(title + "×");
            button.setText(selected ? format.format(active) + "×" : title);
        }
    }

    private void applyPinchZoom() {
        if (applyingPinchZoom || queuedPinchZoom == null) return;
        float value = queuedPinchZoom;
        queuedPinchZoom = null;
        if (value == shownZoom) return;
        applyingPinchZoom = true;
        int token = transition;
        handler.post(() -> {
            float actual = applyZoom(value);
            activity.runOnUiThread(() -> {
                applyingPinchZoom = false;
                if (finished.get()) return;
                if (transition == token) markZoom(actual);
                applyPinchZoom();
            });
        });
    }

    private float applyZoom(float factor) {
        if (finished.get() || session == null) return zoom;
        float previous = zoom;
        try { zoom = factor; repeat(recording); }
        catch (Exception ignored) { zoom = previous; }
        return zoom;
    }

    private void changeZoom(float factor) {
        if (finished.get() || !view.isAvailable()) return;
        queuedPinchZoom = null;
        int token = ++transition;
        zoomCover.animate().cancel();
        // Downsample the last visible frame for a soft handoff while the HAL changes lenses.
        zoomCover.setImageBitmap(view.getBitmap(Math.max(1, view.getWidth()/24), Math.max(1, view.getHeight()/24)));
        zoomCover.setVisibility(View.VISIBLE);
        zoomCover.setAlpha(0);
        zoomCover.animate().alpha(1).setDuration(ValueAnimator.areAnimatorsEnabled() ? 100 : 0).withEndAction(() ->
            handler.post(() -> {
                if (finished.get() || session == null) return;
                float actual = applyZoom(factor);
                activity.runOnUiThread(() -> {
                    if (transition == token) { markZoom(actual); zoomCover.postDelayed(() -> { if (transition == token) revealAfterFrame = token; }, 110); }
                });
            })).start();
    }
    @Override public boolean onSurfaceTextureDestroyed(SurfaceTexture value) {
        if (finished.get()) return true;
        ownsDetachedTexture = true;
        pause();
        // The camera thread releases this texture after closing the session.
        return false;
    }

    private void layoutPreview() {
        Size stream = size;
        if (stream == null || view.getWidth() == 0 || view.getHeight() == 0) return;
        int w = view.getWidth(), h = view.getHeight();
        int previewRotation = sensorReady ? computeRotation(displayRotation) : rotation;
        boolean quarter = previewRotation % 180 != 0;
        float aspect = quarter ? (float)stream.getHeight()/stream.getWidth() : (float)stream.getWidth()/stream.getHeight();
        float fitW = Math.min(w, h * aspect), fitH = fitW / aspect;
        Matrix matrix = new Matrix();
        // TextureView applies the sensor transform in portrait. Compensate display rotation on resize.
        int turn = displayRotation == Surface.ROTATION_270 ? 90 : -displayRotation * 90;
        matrix.setRotate(turn, w / 2f, h / 2f);
        boolean sideways = displayRotation % 2 == 1;
        matrix.postScale(fitW / (sideways ? h : w), fitH / (sideways ? w : h), w / 2f, h / 2f);
        view.setTransform(matrix);
        focus.picture.set((w-fitW)/2, (h-fitH)/2, (w+fitW)/2, (h+fitH)/2);
        focus.invalidate();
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
            showZooms(manager, c);
            StreamConfigurationMap map = c.get(CameraCharacteristics.SCALER_STREAM_CONFIGURATION_MAP);
            Size[] previews = map.getOutputSizes(SurfaceTexture.class), movies = map.getOutputSizes(MediaRecorder.class);
            Range<Integer>[] rates = c.get(CameraCharacteristics.CONTROL_AE_AVAILABLE_TARGET_FPS_RANGES);
            List<Choice> choices = new ArrayList<>();
            MediaCodecList codecs = new MediaCodecList(MediaCodecList.REGULAR_CODECS);
            Size[] encodable = map.getOutputSizes(MediaCodec.class);
            for (int i = 0; presets != null && i < presets.length(); i++) {
                JSONObject preset = presets.optJSONObject(i);
                if (preset == null || rates == null || encodable == null) continue;
                int height = preset.optInt("height"), fps = preset.optInt("rate");
                Size target = new Size(height * 16 / 9, height);
                if (fps <= 0 || !Arrays.asList(encodable).contains(target) || !Arrays.asList(previews).contains(target)) continue;
                long interval = Math.max(map.getOutputMinFrameDuration(MediaCodec.class, target),
                    map.getOutputMinFrameDuration(SurfaceTexture.class, target));
                if (interval > 0 && 1e9 / interval + 0.5 < fps) continue;
                Range<Integer> range = null;
                for (Range<Integer> candidate : rates) {
                    if (candidate.getUpper() == fps && (range == null || candidate.getLower() > range.getLower())) range = candidate;
                }
                if (range != null && ReviewMovieWriter.encoder(codecs, target, fps) != null) {
                    choices.add(new Choice(i, target, fps, preset.optString("label"), range));
                }
            }
            int fps = 30;
            if (!choices.isEmpty()) {
                Choice active = choices.get(0);
                for (Choice choice : choices) {
                    int heightGap = Math.abs(choice.size.getHeight() - preferredHeight);
                    int activeGap = Math.abs(active.size.getHeight() - preferredHeight);
                    if (heightGap < activeGap || (heightGap == activeGap &&
                        Math.abs(choice.fps - preferredRate) < Math.abs(active.fps - preferredRate))) active = choice;
                }
                size = active.size; frameRate = active.range; fps = active.fps;
                Choice current = active;
                activity.runOnUiThread(() -> showFormats(choices, current));
            } else {
                long best = Long.MAX_VALUE;
                for (Size candidate : movies) {
                    if (!Arrays.asList(previews).contains(candidate) || candidate.getWidth() % 2 != 0 || candidate.getHeight() % 2 != 0) continue;
                    long distance = Math.abs(candidate.getWidth() - 1280L) + Math.abs(candidate.getHeight() - 720L);
                    if (distance < best) { size = candidate; best = distance; }
                }
                if (rates != null) for (Range<Integer> rate : rates) {
                    if (rate.getUpper() <= 30 && (frameRate == null || rate.getUpper() > frameRate.getUpper()
                        || rate.getUpper().equals(frameRate.getUpper()) && rate.getLower() > frameRate.getLower())) frameRate = rate;
                }
                if (frameRate != null) fps = frameRate.getUpper();
            }
            if (size == null) throw new IllegalStateException("Video size unavailable");
            sensorOrientation = c.get(CameraCharacteristics.SENSOR_ORIENTATION);
            front = Integer.valueOf(CameraCharacteristics.LENS_FACING_FRONT).equals(c.get(CameraCharacteristics.LENS_FACING));
            sensorReady = true;
            displayRotation = currentDisplayRotation();
            rotation = computeRotation(displayRotation);
            int[] modes = c.get(CameraCharacteristics.CONTROL_AF_AVAILABLE_MODES);
            if (modes != null) for (int mode : modes) if (mode == CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_VIDEO) continuousFocus = true;
            configureMetering(c, modes);
            texture.setDefaultBufferSize(size.getWidth(), size.getHeight());
            preview = new Surface(texture);
            writer = new ReviewMovieWriter(file, size, fps, rotation, audio, activity.getAssets(), preparation, reviews, fits);
            activity.runOnUiThread(this::refreshDisplayRotation);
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

    private void showFormats(List<Choice> choices, Choice current) {
        if (finished.get()) return;
        formatButton.setText(current.label);
        formatButton.setVisibility(View.VISIBLE);
        formatButton.setOnClickListener(v -> {
            PopupMenu menu = new PopupMenu(activity, formatButton);
            for (Choice choice : choices) {
                menu.getMenu().add(1, choice.index, choice.index, choice.label);
            }
            menu.getMenu().setGroupCheckable(1, true, true);
            menu.getMenu().findItem(current.index).setChecked(true);
            menu.setOnMenuItemClickListener(item -> {
                if (item.getItemId() != current.index) {
                    nextFormat = item.getItemId();
                    shutter.setEnabled(false);
                    cancel();
                }
                return true;
            });
            menu.show();
        });
    }

    // Camera thread. Rebuild the same metering regions on zoom and on preview -> record.
    private Rect sensor;
    private volatile boolean front;
    private boolean pointAF, pointAE, canLock, lockRequested, aeLocked;
    private float focusX, focusY;
    private int selection, compensation, minSteps, maxSteps;
    private boolean metering, scanning;

    private void configureMetering(CameraCharacteristics info, int[] modes) {
        sensor = info.get(CameraCharacteristics.SENSOR_INFO_ACTIVE_ARRAY_SIZE);
        if (sensor == null) return;
        Integer af = info.get(CameraCharacteristics.CONTROL_MAX_REGIONS_AF);
        Integer ae = info.get(CameraCharacteristics.CONTROL_MAX_REGIONS_AE);
        if (af != null && af > 0 && modes != null) {
            for (int mode : modes) if (mode == CaptureRequest.CONTROL_AF_MODE_AUTO) pointAF = true;
        }
        pointAE = ae != null && ae > 0;
        canLock = pointAF && pointAE && Boolean.TRUE.equals(info.get(CameraCharacteristics.CONTROL_AE_LOCK_AVAILABLE));
        Range<Integer> range = info.get(CameraCharacteristics.CONTROL_AE_COMPENSATION_RANGE);
        android.util.Rational step = info.get(CameraCharacteristics.CONTROL_AE_COMPENSATION_STEP);
        if (range != null && step != null && step.floatValue() > 0) {
            int limit = Math.round(3 / step.floatValue());
            minSteps = range.clamp(-limit);
            maxSteps = range.clamp(limit);
        }
    }

    private MeteringRectangle[] region() {
        // CONTROL_ZOOM_RATIO already redefines active-array coordinates. Only legacy crop zoom needs scaling.
        float factor = zoomSensor == null ? 1 : zoom;
        float w = sensor.width()/factor, h = sensor.height()/factor;
        float aspect = (float)size.getWidth()/size.getHeight();
        w = Math.min(w, h * aspect);
        h = w / aspect;
        int side = Math.max(1, Math.round(Math.min(w,h) * .12f));
        float x = Math.max(0, Math.min(w - side, focusX * w - side/2f));
        float y = Math.max(0, Math.min(h - side, focusY * h - side/2f));
        int left = Math.round(sensor.exactCenterX() - w/2 + x);
        int top = Math.round(sensor.exactCenterY() - h/2 + y);
        return new MeteringRectangle[]{new MeteringRectangle(left, top, side, side, MeteringRectangle.METERING_WEIGHT_MAX)};
    }

    private void selectPoint(float u, float v, boolean hold) {
        if (finished.get() || session == null || (!pointAF && !pointAE)) return;
        int token = ++selection;
        float x = front ? 1-u : u;
        switch (rotation) {
            case 90: focusX = v; focusY = 1-x; break;
            case 180: focusX = 1-x; focusY = 1-v; break;
            case 270: focusX = 1-v; focusY = x; break;
            default: focusX = x; focusY = v;
        }
        metering = scanning = true;
        lockRequested = hold && canLock;
        aeLocked = false;
        compensation = 0;
        try {
            if (pointAF) {
                CaptureRequest.Builder trigger = request(recording);
                trigger.set(CaptureRequest.CONTROL_AF_TRIGGER, CaptureRequest.CONTROL_AF_TRIGGER_CANCEL);
                session.capture(trigger.build(), null, handler);
                trigger.set(CaptureRequest.CONTROL_AF_TRIGGER, CaptureRequest.CONTROL_AF_TRIGGER_START);
                session.capture(trigger.build(), null, handler);
            }
            repeat(recording);
            activity.runOnUiThread(() -> focus.show(u, v, minSteps, maxSteps));
            // A tap yields back to continuous AF. Keep the selected point and EV while
            // the user is adjusting exposure. An unsuccessful lock always times out.
            handler.postDelayed(() -> {
                if (token != selection || finished.get() || session == null) return;
                if (lockRequested) resetMetering();
                else if (!aeLocked && continuousFocus) {
                    scanning = false;
                    try { repeat(recording); } catch (Exception error) { resetMetering(); }
                }
            }, 4000);
        } catch (Exception error) { resetMetering(); }
    }

    private void resetMetering() {
        if (finished.get() || session == null) return;
        selection++;
        metering = lockRequested = aeLocked = false;
        try { repeat(recording); } catch (Exception ignored) { /* Camera is closing. */ }
        activity.runOnUiThread(focus::clear);
    }

    private void expose(int steps) {
        if (finished.get() || session == null || compensation == steps) return;
        compensation = steps;
        try { repeat(recording); } catch (Exception error) { resetMetering(); }
    }

    private final CameraCaptureSession.CaptureCallback checkLock = new CameraCaptureSession.CaptureCallback() {
        @Override public void onCaptureCompleted(CameraCaptureSession owner, CaptureRequest request, TotalCaptureResult result) {
            if (finished.get() || !lockRequested || !Integer.valueOf(selection).equals(request.getTag())) return;
            Integer af = result.get(CaptureResult.CONTROL_AF_STATE), ae = result.get(CaptureResult.CONTROL_AE_STATE);
            if (af == null || af != CaptureResult.CONTROL_AF_STATE_FOCUSED_LOCKED || ae == null) return;
            if (!aeLocked && (ae == CaptureResult.CONTROL_AE_STATE_CONVERGED || ae == CaptureResult.CONTROL_AE_STATE_FLASH_REQUIRED)) {
                aeLocked = true;
                try { repeat(recording); } catch (Exception error) { resetMetering(); }
            } else if (aeLocked && ae == CaptureResult.CONTROL_AE_STATE_LOCKED) {
                lockRequested = false;
                activity.runOnUiThread(focus::confirmLock);
                try { repeat(recording); } catch (Exception error) { resetMetering(); }
            }
        }
    };

    private CaptureRequest.Builder request(boolean record) throws Exception {
        CaptureRequest.Builder request = camera.createCaptureRequest(record ? CameraDevice.TEMPLATE_RECORD : CameraDevice.TEMPLATE_PREVIEW);
        if (zoom != 1f) {
            if (zoomSensor != null) {
                int width = Math.round(zoomSensor.width() / zoom), height = Math.round(zoomSensor.height() / zoom);
                int left = zoomSensor.left + (zoomSensor.width() - width) / 2;
                int top = zoomSensor.top + (zoomSensor.height() - height) / 2;
                request.set(CaptureRequest.SCALER_CROP_REGION, new Rect(left, top, left + width, top + height));
            } else if (Build.VERSION.SDK_INT >= 30) request.set(CaptureRequest.CONTROL_ZOOM_RATIO, zoom);
        }
        request.addTarget(preview);
        if (record) request.addTarget(writer.input());
        if (frameRate != null) request.set(CaptureRequest.CONTROL_AE_TARGET_FPS_RANGE, frameRate);
        if (continuousFocus) request.set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_CONTINUOUS_VIDEO);
        if (metering) {
            MeteringRectangle[] regions = region();
            if (pointAF) {
                if (scanning) request.set(CaptureRequest.CONTROL_AF_MODE, CaptureRequest.CONTROL_AF_MODE_AUTO);
                request.set(CaptureRequest.CONTROL_AF_REGIONS, regions);
            }
            if (pointAE) request.set(CaptureRequest.CONTROL_AE_REGIONS, regions);
            if (canLock) request.set(CaptureRequest.CONTROL_AE_LOCK, aeLocked);
            request.setTag(selection);
        }
        if (compensation != 0) request.set(CaptureRequest.CONTROL_AE_EXPOSURE_COMPENSATION, compensation);
        return request;
    }

    private void repeat(boolean record) throws Exception {
        session.setRepeatingRequest(request(record).build(), lockRequested ? checkLock : null, handler);
    }
    private void toggle(int startDisplay) {
        if (finished.get() || session == null) return;
        if (recording) { finish(true, null, true); return; }
        try {
            displayRotation = startDisplay;
            rotation = computeRotation(startDisplay);
            writer.start(rotation);
            recordingStartedAt = System.currentTimeMillis();
            repeat(true);
            recording = true;
            activity.runOnUiThread(() -> { layoutPreview(); showStopButton(); });
        } catch (Exception e) { finish(false, e, false); }
    }
    private void finish(boolean keep, Exception problem) {
        finish(keep, problem, keep);
    }
    private void finish(boolean keep, Exception problem, boolean animate) {
        if (!finished.compareAndSet(false, true)) return;
        if (keep && animate) activity.runOnUiThread(() -> animateShutter(0));
        if (session != null) session.close();
        if (camera != null) camera.close();
        try { if (writer != null) writer.finish(); }
        catch (Exception e) { if (keep) problem = e; }
        if (preview != null) preview.release();
        boolean saved = keep && problem == null;
        if (!saved) file.delete();
        Exception error = problem;
        Runnable dismiss = () -> {
            if (displayManager != null && displayListener != null) {
                displayManager.unregisterDisplayListener(displayListener);
                displayListener = null;
            }
            if (dialog != null && dialog.isShowing()) dialog.dismiss();
            if (ownsDetachedTexture && texture != null) texture.release();
            completion.finish(saved ? file : null, error, recording);
        };
        activity.runOnUiThread(() -> {
            if (keep && animate && shutterTransition != null && shutterTransition.isRunning()) {
                shutterTransition.addListener(new AnimatorListenerAdapter() {
                    @Override public void onAnimationEnd(Animator animation) { dismiss.run(); }
                });
            } else dismiss.run();
        });
        if (!opening) cameraThread.quitSafely();
    }
}
