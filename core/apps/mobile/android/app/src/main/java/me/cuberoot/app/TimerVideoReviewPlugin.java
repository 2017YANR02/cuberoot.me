package me.cuberoot.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Log;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.FileUtils;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "TimerVideoReview", permissions = {
    @Permission(alias = "camera", strings = Manifest.permission.CAMERA),
    @Permission(alias = "microphone", strings = Manifest.permission.RECORD_AUDIO)
})
public class TimerVideoReviewPlugin extends Plugin {
    private final ExecutorService reviews = Executors.newSingleThreadExecutor();
    private final ExecutorService media = Executors.newSingleThreadExecutor();
    private final Map<String, Clip> clips = new HashMap<>();
    private PluginCall picking;
    private ReviewEngine.Preparation preparing;
    private String warmSession;
    private ReviewEngine.Preparation warmModels;
    private ReviewCaptureCamera camera;
    private ReviewCaptureFits cameraFits;
    private void endPicker() {
        if (camera != null) { camera.cancel(); camera = null; }
        if (cameraFits != null) { cameraFits.close(reviews); cameraFits = null; }
        picking = null;
        if (preparing != null) preparing.cancel(reviews);
        preparing = null;
    }

    private static class Clip {
        final File file;
        final String session;
        final double duration, fps;
        final int width, height;
        ReviewEngine job;
        ReviewCaptureFits capture;
        ReviewEngine.Preparation preparation;
        Clip(File file, String session) throws Exception {
            this.file = file;
            this.session = session;
            MediaExtractor input = new MediaExtractor();
            try {
                input.setDataSource(file.getPath());
                MediaFormat format = ReviewEngine.selectVideo(input);
                duration = videoDuration(format, file);
                int reportedFps = ReviewEngine.number(format, MediaFormat.KEY_FRAME_RATE, 30);
                fps = reportedFps > 0 ? reportedFps : 30;
                boolean swap = ReviewEngine.number(format, MediaFormat.KEY_ROTATION, 0) % 180 != 0;
                width = format.getInteger(swap ? MediaFormat.KEY_HEIGHT : MediaFormat.KEY_WIDTH);
                height = format.getInteger(swap ? MediaFormat.KEY_WIDTH : MediaFormat.KEY_HEIGHT);
                if (!(duration > 0 && width > 0 && height > 0)) throw new IllegalArgumentException("Invalid video");
            } finally { input.release(); }
        }
        private static double videoDuration(MediaFormat format, File file) throws Exception {
            if (format.containsKey(MediaFormat.KEY_DURATION)) {
                long micros = format.getLong(MediaFormat.KEY_DURATION);
                if (micros > 0) return micros / 1e6;
            }
            MediaMetadataRetriever reader = new MediaMetadataRetriever();
            try {
                reader.setDataSource(file.getPath());
                return Long.parseLong(reader.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)) / 1000.0;
            } finally { reader.release(); }
        }

    }

    private void discardWarmModels() {
        if (warmModels != null) warmModels.cancel(reviews);
        warmModels = null; warmSession = null;
    }
    @PluginMethod public synchronized void prepare(PluginCall call) {
        String session = call.getString("session");
        if (session == null) { call.reject("Missing review session"); return; }
        if (picking == null && !session.equals(warmSession)) {
            discardWarmModels();
            warmSession = session;
            ReviewEngine.Preparation models = new ReviewEngine.Preparation();
            warmModels = models;
            reviews.execute(() -> models.load(getContext().getAssets()));
        }
        call.resolve();
    }
    @PluginMethod public synchronized void pick(PluginCall call) {
        if (picking != null || call.getString("session") == null) { call.reject("Video picker unavailable"); return; }
        picking = call;
        if ("camera".equals(call.getString("source")) && (getPermissionState("camera") != PermissionState.GRANTED
            || getPermissionState("microphone") == PermissionState.PROMPT)) {
            requestPermissionForAliases(new String[]{"camera", "microphone"}, call, "cameraGranted");
        } else launchPicker(call);
    }
    @PermissionCallback private synchronized void cameraGranted(PluginCall call) {
        if (call != picking) return;
        if (getPermissionState("camera") == PermissionState.GRANTED) launchPicker(call);
        else { endPicker(); call.reject("Camera permission required"); }
    }
    private void launchPicker(PluginCall call) {
        try {
            ReviewEngine.Preparation models;
            if (call.getString("session").equals(warmSession)) {
                models = warmModels;
                warmModels = null; warmSession = null;
            } else {
                discardWarmModels();
                models = new ReviewEngine.Preparation();
                reviews.execute(() -> models.load(getContext().getAssets()));
            }
            preparing = models;
            if ("camera".equals(call.getString("source"))) {
                boolean audio = getPermissionState("microphone") == PermissionState.GRANTED;
                File file = temporaryClip();
                ReviewCaptureFits fits = new ReviewCaptureFits(getContext());
                cameraFits = fits;
                reviews.execute(() -> fits.prepare(getContext().getAssets(), models));
                camera = new ReviewCaptureCamera(getActivity(), file, audio, models, reviews, cameraFits,
                    (movie, error, started) -> recorded(call, movie, error, started));
                getActivity().runOnUiThread(() -> {
                    synchronized (this) {
                        if (call != picking) return;
                        try { camera.show(); }
                        catch (RuntimeException e) { endPicker(); call.reject(e.getMessage(), e); }
                    }
                });
            } else {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("video/*");
                startActivityForResult(call, intent, "picked");
            }
        } catch (Exception e) { endPicker(); call.reject(e.getMessage(), e); }
    }

    private synchronized void recorded(PluginCall call, File movie, Exception error, boolean started) {
        if (picking != call) { if (movie != null) movie.delete(); return; }
        camera = null;
        if (error != null && !started && !getActivity().isFinishing()) {
            // Some older camera HALs cannot configure concurrent preview and encoder surfaces.
            // Preserve their system camera picker and use file recognition after capture.
            if (cameraFits != null) { cameraFits.close(reviews); cameraFits = null; }
            Log.w("CubeReview", "Opening platform camera after a viewfinder failure", error);
            try { startActivityForResult(call, new Intent(MediaStore.ACTION_VIDEO_CAPTURE), "picked"); return; }
            catch (RuntimeException unavailable) { error.addSuppressed(unavailable); }
        }
        if (movie == null) {
            endPicker();
            if (error == null) call.resolve(new JSObject().put("cancelled", true)); else call.reject(error.getMessage(), error);
            return;
        }
        media.execute(() -> ownClip(call, movie));
    }
    private File temporaryClip() throws java.io.IOException {
        File dir = new File(getContext().getCacheDir(), "video-review");
        Files.createDirectories(dir.toPath());
        return File.createTempFile("clip-", ".mp4", dir);
    }
    @ActivityCallback private synchronized void picked(PluginCall call, ActivityResult result) {
        if (call == null || picking != call) return;
        Uri uri = result.getData() == null ? null : result.getData().getData();
        if (result.getResultCode() != Activity.RESULT_OK || uri == null) {
            endPicker(); call.resolve(new JSObject().put("cancelled", true)); return;
        }
        media.execute(() -> importClip(call, uri));
    }
    private void importClip(PluginCall call, Uri uri) {
        File copy = null;
        try {
            copy = temporaryClip();
            try (InputStream in = getContext().getContentResolver().openInputStream(uri)) {
                if (in == null) throw new IllegalStateException("Video unavailable");
                Files.copy(in, copy.toPath(), StandardCopyOption.REPLACE_EXISTING);
            }
            ownClip(call, copy);
            copy = null;
        } catch (Exception e) {
            synchronized (this) { if (picking == call) { endPicker(); call.reject(e.getMessage(), e); } }
        } finally { if (copy != null) copy.delete(); }
    }
    private void ownClip(PluginCall call, File copy) {
        try {
            Clip clip = new Clip(copy, call.getString("session"));
            String id = UUID.randomUUID().toString();
            String url = FileUtils.getPortablePath(getContext(), getBridge().getLocalUrl(), Uri.fromFile(copy));
            synchronized (this) {
                if (picking != call) return;
                clip.capture = cameraFits;
                cameraFits = null;
                clip.preparation = preparing;
                preparing = null;
                clips.put(id, clip);
                copy = null;
                picking = null;
                call.resolve(new JSObject().put("id", id).put("url", url).put("duration", clip.duration)
                    .put("fps", clip.fps).put("width", clip.width).put("height", clip.height));
            }
        } catch (Exception e) {
            synchronized (this) { if (picking == call) { endPicker(); call.reject(e.getMessage(), e); } }
        } finally { if (copy != null) copy.delete(); }
    }

    private Clip clip(PluginCall call) {
        Clip clip = clips.get(call.getString("id"));
        if (clip != null && clip.session.equals(call.getString("session"))) return clip;
        call.reject("Video selection expired"); return null;
    }

    @PluginMethod public synchronized void thumbnails(PluginCall call) {
        Clip clip = clip(call);
        if (clip == null) return;
        media.execute(() -> {
            MediaMetadataRetriever reader = new MediaMetadataRetriever();
            try {
                reader.setDataSource(clip.file.getPath());
                JSArray images = new JSArray();
                for (int i = 0; i < 10; i++) {
                    long us = (long)((i + 0.5) * clip.duration * 100000);
                    int mode = MediaMetadataRetriever.OPTION_CLOSEST_SYNC;
                    Bitmap frame = Build.VERSION.SDK_INT >= 27 ? reader.getScaledFrameAtTime(us, mode, 144, 96) : reader.getFrameAtTime(us, mode);
                    if (frame == null) { images.put(""); continue; }
                    double scale = Math.min(1, Math.min(144.0/frame.getWidth(), 96.0/frame.getHeight()));
                    Bitmap small = Bitmap.createScaledBitmap(frame, Math.max(1,(int)(scale*frame.getWidth())),
                        Math.max(1,(int)(scale*frame.getHeight())), true);
                    if (small != frame) frame.recycle();
                    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                    small.compress(Bitmap.CompressFormat.JPEG, 70, bytes);
                    small.recycle();
                    images.put("data:image/jpeg;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP));
                }
                call.resolve(new JSObject().put("images", images));
            } catch (Exception e) { call.reject(e.getMessage(), e); }
            finally { try { reader.release(); } catch (Exception ignored) {} }
        });
    }

    @PluginMethod public synchronized void preview(PluginCall call) {
        Clip clip = clip(call);
        if (clip == null) return;
        String batch = clip.job == null ? null : clip.job.takePreview();
        try { call.resolve(batch == null ? new JSObject() : new JSObject(batch)); }
        catch (org.json.JSONException error) { call.reject("Invalid preview frame", error); }
    }

    @PluginMethod public synchronized void reconstruct(PluginCall call) {
        Clip clip = clip(call);
        if (clip == null) return;
        double start = call.getData().optDouble("start"), end = call.getData().optDouble("end");
        if (clip.job != null || !(start >= 0 && end > start && end <= clip.duration + 0.000001)) {
            call.reject("Invalid review range"); return;
        }
        JSObject crop = call.getObject("crop");
        try { ReviewEngine.region(crop, clip.width, clip.height); }
        catch (IllegalArgumentException e) { call.reject(e.getMessage(), e); return; }
        ReviewEngine job = new ReviewEngine();
        clip.job = job;
        String id = call.getString("id");
        reviews.execute(() -> {
            try {
                JSObject result = job.run(getContext().getAssets(), clip.preparation, clip.capture, clip.file, clip.fps, start, end, crop,
                    call.getString("scramble", ""), call.getString("language", "en"), value ->
                        notifyListeners("progress", new JSObject().put("id", id).put("value", value)));
                synchronized (this) {
                    if (clips.get(id) == clip) call.resolve(result); else call.reject("Cancelled");
                }
            } catch (Exception e) { call.reject(e.getMessage(), e.getMessage(), e); }
            finally { synchronized (this) { clip.job = null; if (clips.get(id) != clip) clip.file.delete(); } }
        });
    }

    @PluginMethod public synchronized void release(PluginCall call) {
        String session = call.getString("session"), id = call.getString("id");
        if (session == null) { call.reject("Missing review session"); return; }
        if (id == null && session.equals(warmSession)) discardWarmModels();
        if (id == null && picking != null && session.equals(picking.getString("session"))) {
            picking.resolve(new JSObject().put("cancelled", true)); endPicker();
        }
        clips.entrySet().removeIf(entry -> {
            Clip clip = entry.getValue();
            if (!session.equals(clip.session) || (id != null && !id.equals(entry.getKey()))) return false;
            clip.preparation.cancel(reviews);
            if (clip.capture != null) clip.capture.close(reviews);
            if (clip.job != null) clip.job.cancel(); else clip.file.delete();
            return true;
        });
        call.resolve();
    }
    @Override protected synchronized void handleOnPause() { if (camera != null) camera.cancel(); }
    @Override protected synchronized void handleOnDestroy() {
        discardWarmModels();
        endPicker();
        for (Clip clip : clips.values()) {
            clip.preparation.cancel(reviews);
            if (clip.capture != null) clip.capture.close(reviews);
            if (clip.job != null) clip.job.cancel(); else clip.file.delete();
        }
        clips.clear();
        reviews.shutdown();
        media.shutdown();
    }
}
