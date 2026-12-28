package me.cuberoot.app;

import android.Manifest;
import android.app.Activity;
import android.app.Dialog;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.os.Environment;
import android.widget.Toast;
import java.io.IOException;
import java.io.OutputStream;
import android.graphics.Bitmap;
import android.media.MediaExtractor;
import android.media.MediaActionSound;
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
    @Permission(alias = "legacyGallery", strings = Manifest.permission.WRITE_EXTERNAL_STORAGE),
    @Permission(alias = "camera", strings = Manifest.permission.CAMERA),
    @Permission(alias = "microphone", strings = Manifest.permission.RECORD_AUDIO)
})
public class TimerVideoReviewPlugin extends Plugin {
    private final ExecutorService reviews = Executors.newSingleThreadExecutor();
    private final ExecutorService media = Executors.newSingleThreadExecutor();
    private final Map<String, Clip> clips = new HashMap<>();
    private volatile PluginCall picking;
    private String modelDirectory;
    @Override public void load() {
        super.load();
        modelDirectory = ReviewModels.external(getContext()) ? null : "";
    }
    private Dialog modelDialog;
    private CubeRootSheetDialog.ProgressHandle modelProgress;
    private ReviewEngine.Preparation preparing;
    private String warmSession;
    private ReviewEngine.Preparation warmModels;
    private ReviewCaptureCamera camera;
    private MediaActionSound shutterSounds;
    private ReviewCaptureFits cameraFits;
    private void dismissModels() {
        Dialog dialog = modelDialog;
        modelDialog = null;
        CubeRootSheetDialog.ProgressHandle progress = modelProgress;
        modelProgress = null;
        if (dialog != null || progress != null) {
            getActivity().runOnUiThread(() -> {
                if (progress != null) progress.dismiss();
                if (dialog != null && dialog.isShowing()) dialog.dismiss();
            });
        }
    }
    private void endPicker() {
        dismissModels();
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
        void discardFiles() {
            file.delete();
            ReviewEngine.replayFile(file).delete();
        }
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
        if (modelDirectory != null && picking == null && !session.equals(warmSession)) {
            discardWarmModels();
            warmSession = session;
            ReviewEngine.Preparation models = new ReviewEngine.Preparation(modelDirectory);
            warmModels = models;
            reviews.execute(() -> models.load(getContext().getAssets()));
        }
        call.resolve();
    }
    @PluginMethod public synchronized void pick(PluginCall call) {
        if (picking != null || call.getString("session") == null) { call.reject("Video picker unavailable"); return; }
        picking = call;
        if (modelDirectory == null) checkModels(call, false);
        else openPicker(call);
    }

    private synchronized void cancelModels(PluginCall call) {
        if (picking != call) return;
        endPicker();
        call.resolve(new JSObject().put("cancelled", true));
    }

    private synchronized void checkModels(PluginCall call, boolean download) {
        if (picking != call) return;
        reviews.execute(() -> {
            try {
                ReviewModels models = new ReviewModels(getContext());
                if (models.remaining > 0 && !download) {
                    getActivity().runOnUiThread(() -> promptModels(call, models.remaining));
                    return;
                }
                if (models.remaining > 0) {
                    getActivity().runOnUiThread(() -> showProgress(call));
                    models.download(() -> picking != call, new java.util.function.IntConsumer() {
                        long received;
                        int last;
                        public void accept(int bytes) {
                            received += bytes;
                            int percent = (int) (100 * received / models.remaining);
                            if (percent == last) return;
                            last = percent;
                            getActivity().runOnUiThread(() -> {
                                if (picking == call && modelProgress != null)
                                    modelProgress.update(getContext().getString(R.string.review_model_progress, percent), percent);
                            });
                        }
                    });
                }
                getActivity().runOnUiThread(() -> modelsReady(call, models.path()));
            } catch (Exception error) {
                if (picking != call) return;
                Log.w("CubeReview", "Could not prepare models", error);
                getActivity().runOnUiThread(() -> promptModels(call, 0));
            }
        });
    }

    private synchronized void promptModels(PluginCall call, long bytes) {
        if (picking != call) return;
        dismissModels();
        modelDialog = CubeRootSheetDialog.showAlertCard(
            getActivity(),
            getContext().getString(R.string.review_model_title),
            bytes == 0 ? getContext().getString(R.string.review_model_error)
                : getContext().getString(R.string.review_model_message, bytes / 1e6),
            false,
            getContext().getString(bytes == 0 ? R.string.review_model_retry : R.string.review_model_download),
            () -> checkModels(call, bytes > 0),
            getContext().getString(android.R.string.cancel),
            () -> cancelModels(call),
            () -> cancelModels(call)
        );
    }

    private synchronized void showProgress(PluginCall call) {
        if (picking != call) return;
        dismissModels();
        modelProgress = CubeRootSheetDialog.showProgressCard(
            getActivity(),
            getContext().getString(R.string.review_model_title),
            getContext().getString(R.string.review_model_progress, 0),
            getContext().getString(android.R.string.cancel),
            () -> cancelModels(call)
        );
    }

    private synchronized void modelsReady(PluginCall call, String directory) {
        if (picking != call) return;
        dismissModels();
        modelDirectory = directory;
        openPicker(call);
    }

    private void openPicker(PluginCall call) {
        if ("camera".equals(call.getString("source"))) {
            boolean legacy = Build.VERSION.SDK_INT < 29;
            if (getPermissionState("camera") != PermissionState.GRANTED || getPermissionState("microphone") == PermissionState.PROMPT ||
                (legacy && getPermissionState("legacyGallery") == PermissionState.PROMPT)) {
                requestPermissionForAliases(legacy ? new String[]{"camera", "microphone", "legacyGallery"} : new String[]{"camera", "microphone"}, call, "cameraGranted");
                return;
            }
        }
        launchPicker(call);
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
                models = new ReviewEngine.Preparation(modelDirectory);
                reviews.execute(() -> models.load(getContext().getAssets()));
            }
            preparing = models;
            if ("camera".equals(call.getString("source"))) {
                boolean audio = getPermissionState("microphone") == PermissionState.GRANTED;
                File file = temporaryClip();
                ReviewCaptureFits fits = new ReviewCaptureFits(getContext());
                cameraFits = fits;
                reviews.execute(() -> fits.prepare(getContext().getAssets(), models));
                if (shutterSounds == null) {
                    shutterSounds = new MediaActionSound();
                    shutterSounds.load(MediaActionSound.START_VIDEO_RECORDING);
                    shutterSounds.load(MediaActionSound.STOP_VIDEO_RECORDING);
                }
                camera = new ReviewCaptureCamera(getActivity(), file, audio, models, reviews, cameraFits, shutterSounds,
                    call.getArray("formats"), call.getInt("height", 0), call.getInt("rate", 0), call.getObject("labels"),
                    call.getBoolean("scrambleAvailable", false), call.getBoolean("useScramble", false),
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
        int nextFormat = camera == null ? -1 : camera.nextFormat;
        boolean library = camera != null && camera.openLibrary;
        boolean enabled = camera != null && camera.useScramble;
        if (started && movie != null && camera != null) {
            call.getData().put("recordingStartedAt", camera.recordingStartedAt);
            int[] center = camera.stopCenterOnScreen;
            android.webkit.WebView web = getBridge().getWebView();
            if (center != null && web.getWidth() > 0 && web.getHeight() > 0) {
                int[] origin = new int[2];
                web.getLocationOnScreen(origin);
                call.getData().put("stopAnchor", new JSObject()
                    .put("x", (center[0] - origin[0]) / (double) web.getWidth())
                    .put("y", (center[1] - origin[1]) / (double) web.getHeight()));
            }
        }
        call.getData().put("useScramble", enabled);
        camera = null;
        if (library && !started) {
            endPicker();
            call.resolve(new JSObject().put("openLibrary", true).put("useScramble", enabled));
            return;
        }
        if (nextFormat >= 0 && !started && movie == null && error == null) {
            endPicker();
            call.resolve(new JSObject().put("changeFormat", nextFormat).put("useScramble", enabled));
            return;
        }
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
            if (error == null) call.resolve(new JSObject().put("cancelled", true).put("useScramble", enabled)); else call.reject(error.getMessage(), error);
            return;
        }
        shutterSounds.play(MediaActionSound.STOP_VIDEO_RECORDING);
        media.execute(() -> {
            saveRecordingToGallery(movie);
            ownClip(call, movie);
        });
    }
    private void saveRecordingToGallery(File movie) {
        ContentResolver resolver = getContext().getContentResolver();
        Uri entry = null;
        try {
            ContentValues values = new ContentValues();
            String name = "CubeRoot-" + UUID.randomUUID() + ".mp4";
            values.put(MediaStore.Video.Media.DISPLAY_NAME, name);
            values.put(MediaStore.Video.Media.MIME_TYPE, "video/mp4");
            if (Build.VERSION.SDK_INT >= 29) {
                values.put(MediaStore.Video.Media.RELATIVE_PATH, Environment.DIRECTORY_DCIM + "/CubeRoot");
                values.put(MediaStore.Video.Media.IS_PENDING, 1);
            } else {
                File folder = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DCIM), "CubeRoot");
                Files.createDirectories(folder.toPath());
                values.put(MediaStore.Video.Media.DATA, new File(folder, name).getPath());
            }
            entry = resolver.insert(MediaStore.Video.Media.EXTERNAL_CONTENT_URI, values);
            if (entry == null) throw new IOException("Could not create gallery entry");
            try (OutputStream out = resolver.openOutputStream(entry)) {
                if (out == null) throw new IOException("Could not open gallery entry");
                Files.copy(movie.toPath(), out);
            }
            if (Build.VERSION.SDK_INT >= 29) {
                values.clear();
                values.put(MediaStore.Video.Media.IS_PENDING, 0);
                if (resolver.update(entry, values, null, null) != 1) throw new IOException("Could not publish recording");
            }
        } catch (Exception error) {
            if (entry != null) {
                try { resolver.delete(entry, null, null); }
                catch (RuntimeException cleanup) { error.addSuppressed(cleanup); }
            }
            Log.w("CubeReview", "Could not save recording to gallery", error);
            getActivity().runOnUiThread(() -> Toast.makeText(getContext(), R.string.review_gallery_failed, Toast.LENGTH_LONG).show());
        }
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
        String session = call.getString("session");
        if (session != null) notifyListeners("importState", new JSObject().put("session", session).put("importing", true));
        media.execute(() -> importClip(call, uri));
    }
    private void importClip(PluginCall call, Uri uri) {
        if (picking != call) return;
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
            String poster = "camera".equals(call.getString("source")) ? firstFrame(clip) : null;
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
                call.resolve(new JSObject().put("poster", poster).put("stopAnchor", call.getData().opt("stopAnchor")).put("recordingStartedAt", call.getData().opt("recordingStartedAt")).put("useScramble", call.getBoolean("useScramble", false)).put("id", id).put("url", url).put("duration", clip.duration)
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

    @PluginMethod public synchronized void uploadMovie(PluginCall call) {
        Clip clip = clip(call);
        if (clip == null) return;
        media.execute(() -> {
            java.net.HttpURLConnection request = null;
            try {
                request = (java.net.HttpURLConnection) new java.net.URL(call.getString("url")).openConnection();
                request.setRequestMethod("POST");
                request.setInstanceFollowRedirects(false);
                request.setConnectTimeout(30000);
                request.setReadTimeout(600000);
                request.setRequestProperty("Authorization", "Bearer " + call.getString("token"));
                request.setRequestProperty("Content-Type", "application/octet-stream");
                request.setDoOutput(true);
                request.setFixedLengthStreamingMode(clip.file.length());
                try (java.io.InputStream in = new java.io.FileInputStream(clip.file);
                     java.io.OutputStream out = request.getOutputStream()) {
                    byte[] buffer = new byte[65536];
                    int count;
                    while ((count = in.read(buffer)) != -1) out.write(buffer, 0, count);
                }
                call.resolve(new JSObject().put("status", request.getResponseCode()));
            } catch (Exception e) { call.reject("Movie upload failed", e); }
            finally { if (request != null) request.disconnect(); }
        });
    }

    private static String firstFrame(Clip clip) {
        MediaMetadataRetriever reader = new MediaMetadataRetriever();
        try {
            reader.setDataSource(clip.file.getPath());
            return frameImage(reader, 0, MediaMetadataRetriever.OPTION_CLOSEST, 720, 720);
        } catch (Exception e) {
            Log.w("CubeReview", "Could not read the recording's first frame", e);
            return null;
        } finally { try { reader.release(); } catch (Exception ignored) {} }
    }

    private static String frameImage(MediaMetadataRetriever reader, long us, int mode, int width, int height) {
        Bitmap frame = Build.VERSION.SDK_INT >= 27 ? reader.getScaledFrameAtTime(us, mode, width, height) : reader.getFrameAtTime(us, mode);
        if (frame == null) return null;
        try {
            double scale = Math.min(1, Math.min((double) width / frame.getWidth(), (double) height / frame.getHeight()));
            Bitmap small = Bitmap.createScaledBitmap(frame, Math.max(1, (int)(scale * frame.getWidth())),
                Math.max(1, (int)(scale * frame.getHeight())), true);
            try {
                ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                if (!small.compress(Bitmap.CompressFormat.JPEG, 70, bytes)) return null;
                return "data:image/jpeg;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP);
            } finally { if (small != frame) small.recycle(); }
        } finally { frame.recycle(); }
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
                    String image = frameImage(reader, us, MediaMetadataRetriever.OPTION_CLOSEST_SYNC, 144, 96);
                    images.put(image == null ? "" : image);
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
        JSObject transform = call.getObject("transform");
        try {
            ReviewEngine.Transform userTransform = ReviewEngine.parseTransform(transform);
            int outWidth = userTransform.swapsDimensions() ? clip.height : clip.width;
            int outHeight = userTransform.swapsDimensions() ? clip.width : clip.height;
            ReviewEngine.region(ReviewEngine.mapCropToTransformed(crop, userTransform), outWidth, outHeight);
        } catch (IllegalArgumentException e) { call.reject(e.getMessage(), e); return; }
        ReviewEngine job = new ReviewEngine();
        clip.job = job;
        String id = call.getString("id");
        reviews.execute(() -> {
            try {
                JSObject result = job.run(getContext().getAssets(), clip.preparation, clip.capture, clip.file, clip.fps, start, end, crop, transform,
                    call.getString("scramble", ""), call.getString("language", "en"), value ->
                        notifyListeners("progress", new JSObject().put("id", id).put("value", value)));
                synchronized (this) {
                    if (clips.get(id) == clip) call.resolve(result); else call.reject("Cancelled");
                }
            } catch (ReviewEngine.Failure e) {
                call.reject(e.getMessage(), e.getMessage(), e.diagnostic);
            } catch (Exception e) {
                call.reject(e.getMessage(), e.getMessage(), new JSObject().put("replayAvailable", ReviewEngine.replayFile(clip.file).isFile()));
            } finally { synchronized (this) { clip.job = null; if (clips.get(id) != clip) clip.discardFiles(); } }
        });
    }

    @PluginMethod public synchronized void exportReplay(PluginCall call) {
        Clip clip = clip(call);
        if (clip == null) return;
        if (clip.job != null || !ReviewEngine.replayFile(clip.file).isFile()) {
            call.reject("Diagnostic replay unavailable"); return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/json").putExtra(Intent.EXTRA_TITLE, "cuberoot-review-replay.json");
        startActivityForResult(call, intent, "saveReplay");
    }

    @ActivityCallback private synchronized void saveReplay(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) {
            call.resolve(new JSObject().put("completed", false)); return;
        }
        Clip clip = clip(call);
        if (clip == null) return;
        Uri target = result.getData().getData();
        media.execute(() -> {
            try (OutputStream out = getContext().getContentResolver().openOutputStream(target, "wt")) {
                if (out == null) throw new IOException("Cannot write replay");
                Files.copy(ReviewEngine.replayFile(clip.file).toPath(), out);
            } catch (Exception e) { call.reject("Replay export failed", e); return; }
            call.resolve(new JSObject().put("completed", true));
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
            if (clip.job != null) clip.job.cancel(); else clip.discardFiles();
            return true;
        });
        call.resolve();
    }
    @Override protected synchronized void handleOnPause() { if (camera != null) camera.pause(); }
    @Override protected synchronized void handleOnDestroy() {
        discardWarmModels();
        endPicker();
        if (shutterSounds != null) { shutterSounds.release(); shutterSounds = null; }
        for (Clip clip : clips.values()) {
            clip.preparation.cancel(reviews);
            if (clip.capture != null) clip.capture.close(reviews);
            if (clip.job != null) clip.job.cancel(); else clip.discardFiles();
        }
        clips.clear();
        reviews.shutdown();
        media.shutdown();
    }
}
