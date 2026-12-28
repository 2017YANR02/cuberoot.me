package me.cuberoot.app;

import android.content.res.AssetManager;
import android.graphics.Rect;
import android.media.Image;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.os.SystemClock;
import android.util.Log;
import com.getcapacitor.JSObject;
import java.io.File;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.CancellationException;
import java.util.function.DoubleConsumer;

final class ReviewEngine {
    static { System.loadLibrary("cube_review"); }
    static final class Failure extends IllegalStateException {
        final JSObject diagnostic;
        Failure(String message, JSObject diagnostic) {
            super(message);
            this.diagnostic = diagnostic;
        }
    }
    private static native long prepare(AssetManager assets, String directory);
    private static native void discard(long prepared);
    private static native long detachModelsForRetry(long handle);
    private static native long create(AssetManager assets, long prepared, String scramble, String language, double fps, double start, double end, boolean preview, String directory);
    private static native boolean frame(long handle, ByteBuffer y, int yr, int yp, ByteBuffer u, int ur, int up,
        ByteBuffer v, int vr, int vp, int width, int height, int left, int top, int rotation,
        int userRotation, boolean flipH, boolean flipV, int standard, int range,
        int x, int cropY, int w, int h, int tick);
    private static native void capturePreview(long handle, long captured, int[] ticks, int width, int height);
    private static native String takePreview(long handle);
    private static native byte[] finish(long handle, long captured, int[] ticks, int width, int height, boolean repaired);
    private static native String centerKey(long handle, String scramble);
    private static native long seal(long handle);
    static native void freeCapture(long captured);
    private static native void beginReplay(long handle, String file, String metadata);
    private static native boolean endReplay(long handle, String report);
    static File replayFile(File movie) { return new File(movie.getPath() + ".review.json"); }
    private static native void stop(long handle);
    private static native void destroy(long handle);
    private volatile boolean cancelled;
    private long handle;

    // Native models are owned exclusively by the review executor, including disposal.
    static final class Preparation {
        private final String directory;
        Preparation() { this(""); }
        Preparation(String directory) { this.directory = directory; }
        private long models;
        private volatile boolean cancelled;
        void load(AssetManager assets) {
            if (cancelled) return;
            try { models = prepare(assets, directory); }
            catch (RuntimeException e) { Log.w("CubeReview", "Model preparation will retry on reconstruction", e); }
        }
        long take() { long result = models; models = 0; return result; }
        void keepForRetry(long handle) {
            // The same serial executor performs take, return, and the discard queued by cancel.
            if (!cancelled && models == 0) models = detachModelsForRetry(handle);
        }
        void cancel(java.util.concurrent.Executor executor) {
            cancelled = true;
            executor.execute(() -> { if (models != 0) discard(take()); });
        }
    }

    synchronized String takePreview() { return handle == 0 ? null : takePreview(handle); }

    synchronized void cancel() {
        cancelled = true;
        if (handle != 0) stop(handle);
    }
    private void checkActive() { if (cancelled) throw new CancellationException("Cancelled"); }

    static MediaFormat selectVideo(MediaExtractor extractor) {
        for (int i = 0; i < extractor.getTrackCount(); i++) {
            MediaFormat format = extractor.getTrackFormat(i);
            if (format.getString(MediaFormat.KEY_MIME).startsWith("video/")) {
                extractor.selectTrack(i);
                return format;
            }
        }
        throw new IllegalArgumentException("Video track unavailable");
    }

    static int number(MediaFormat format, String key, int fallback) {
        return format.containsKey(key) ? format.getInteger(key) : fallback;
    }

    static final class Transform {
        static final Transform IDENTITY = new Transform(0, false, false);
        final int rotation;
        final boolean flipH, flipV;
        Transform(int rotation, boolean flipH, boolean flipV) {
            if (rotation != 0 && rotation != 90 && rotation != 180 && rotation != 270) {
                throw new IllegalArgumentException("Invalid transform");
            }
            this.rotation = rotation;
            this.flipH = flipH;
            this.flipV = flipV;
        }
        boolean isIdentity() { return rotation == 0 && !flipH && !flipV; }
        boolean swapsDimensions() { return rotation == 90 || rotation == 270; }
    }

    static Transform parseTransform(JSObject transform) {
        if (transform == null) return Transform.IDENTITY;
        return new Transform(
            transform.optInt("rotation", 0),
            transform.optBoolean("flipH", false),
            transform.optBoolean("flipV", false)
        );
    }

    static JSObject mapCropToTransformed(JSObject crop, Transform transform) {
        if (crop == null || transform == null || transform.isIdentity()) return crop;
        double x = crop.optDouble("x"), y = crop.optDouble("y");
        double w = crop.optDouble("width"), h = crop.optDouble("height");
        if (!(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= 1.000001 && y + h <= 1.000001)) {
            throw new IllegalArgumentException("Invalid crop");
        }
        double[] p1 = transformPoint(x, y, transform);
        double[] p2 = transformPoint(x + w, y + h, transform);
        double left = Math.max(0, Math.min(p1[0], p2[0]));
        double right = Math.min(1, Math.max(p1[0], p2[0]));
        double top = Math.max(0, Math.min(p1[1], p2[1]));
        double bottom = Math.min(1, Math.max(p1[1], p2[1]));
        return new JSObject().put("x", left).put("y", top).put("width", right - left).put("height", bottom - top);
    }

    private static double[] transformPoint(double x, double y, Transform t) {
        double fx = t.flipH ? 1.0 - x : x;
        double fy = t.flipV ? 1.0 - y : y;
        switch (t.rotation) {
            case 90: return new double[]{ 1.0 - fy, fx };
            case 180: return new double[]{ 1.0 - fx, 1.0 - fy };
            case 270: return new double[]{ fy, 1.0 - fx };
            default: return new double[]{ fx, fy };
        }
    }

    static Rect region(JSObject crop, int width, int height) {
        if (crop == null) return new Rect(0, 0, width, height);
        double x = crop.optDouble("x"), y = crop.optDouble("y");
        double w = crop.optDouble("width"), h = crop.optDouble("height");
        if (!(x >= 0 && y >= 0 && w > 0 && h > 0 && x+w <= 1.000001 && y+h <= 1.000001)) {
            throw new IllegalArgumentException("Invalid crop");
        }
        return new Rect((int)Math.floor(x*width), (int)Math.floor(y*height),
            Math.min(width, (int)Math.ceil((x+w)*width)), Math.min(height, (int)Math.ceil((y+h)*height)));
    }

    boolean submit(Image image, MediaFormat output, int rotation, JSObject crop, int tick) {
        return submit(image, output, rotation, Transform.IDENTITY, crop, tick);
    }

    boolean submit(Image image, MediaFormat output, int rotation, Transform transform, JSObject crop, int tick) {
        Rect bounds = image.getCropRect();
        boolean swap = rotation == 90 || rotation == 270;
        int uprightW = swap ? bounds.height() : bounds.width();
        int uprightH = swap ? bounds.width() : bounds.height();
        Transform t = transform == null ? Transform.IDENTITY : transform;
        int outW = t.swapsDimensions() ? uprightH : uprightW;
        int outH = t.swapsDimensions() ? uprightW : uprightH;
        Rect area = region(mapCropToTransformed(crop, t), outW, outH);
        Image.Plane[] p = image.getPlanes();
        return frame(handle, p[0].getBuffer().slice(), p[0].getRowStride(), p[0].getPixelStride(),
            p[1].getBuffer().slice(), p[1].getRowStride(), p[1].getPixelStride(),
            p[2].getBuffer().slice(), p[2].getRowStride(), p[2].getPixelStride(),
            bounds.width(), bounds.height(), bounds.left, bounds.top, rotation,
            t.rotation, t.flipH, t.flipV,
            number(output, MediaFormat.KEY_COLOR_STANDARD, MediaFormat.COLOR_STANDARD_BT601_NTSC),
            number(output, MediaFormat.KEY_COLOR_RANGE, MediaFormat.COLOR_RANGE_LIMITED),
            area.left, area.top, area.width(), area.height(), tick);
    }

    // Use the same 30 Hz sampling grid for live decoding, file decoding and the selected MP4 timestamps.
    static final class SampleClock {
        private final double fps;
        private long origin = -1, lastBucket = -1;
        private int lastTick = -1;
        SampleClock(double fps) { this.fps = fps; }
        int select(long pts) {
            if (origin < 0) origin = pts;
            long bucket = (pts - origin) * 30 / 1_000_000;
            int tick = (int)((pts + 500) / 1000);
            if (tick <= lastTick || (fps > 30.001 && bucket <= lastBucket)) return -1;
            lastTick = tick; lastBucket = bucket;
            return tick;
        }
    }

    private int decode(MediaExtractor input, MediaCodec codec, int rotation, Transform transform, double fps, double start, double end,
                       JSObject crop, DoubleConsumer progress, Set<Integer> selectedTicks) {
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        long startUs = Math.round(start * 1e6), endUs = Math.round(end * 1e6);
        long began = System.nanoTime(), feedNs = 0, outputWaitNs = 0, submitNs = 0;
        input.seekTo(startUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
        SampleClock clock = new SampleClock(selectedTicks == null ? fps : 30);
        int count = 0;
        boolean inputDone = false;
        while (true) {
            checkActive();
            if (!inputDone) {
                long feedStart = System.nanoTime();
                int slot = codec.dequeueInputBuffer(1000);
                if (slot >= 0) {
                    int bytes = input.readSampleData(codec.getInputBuffer(slot), 0);
                    inputDone = bytes < 0;
                    codec.queueInputBuffer(slot, 0, Math.max(0, bytes), inputDone ? 0 : input.getSampleTime(),
                        inputDone ? MediaCodec.BUFFER_FLAG_END_OF_STREAM : 0);
                    if (!inputDone) input.advance();
                }
                feedNs += System.nanoTime() - feedStart;
            }
            long waitStart = System.nanoTime();
            int index = codec.dequeueOutputBuffer(info, 1000);
            outputWaitNs += System.nanoTime() - waitStart;
            if (index < 0) continue;
            try {
                long pts = info.presentationTimeUs;
                if (pts >= endUs) break;
                if (info.size > 0 && pts >= startUs) {
                    int tick = clock.select(pts);
                    if (tick >= 0 && (selectedTicks == null || selectedTicks.contains(tick))) {
                        try (Image image = codec.getOutputImage(index)) {
                            if (image == null) throw new IllegalStateException("Decoder has no video image");
                            count++;
                            long submitStart = System.nanoTime();
                            boolean accepted = submit(image, codec.getOutputFormat(index), rotation, transform, crop, tick);
                            submitNs += System.nanoTime() - submitStart;
                            if (!accepted) break;
                        }
                        if (count % 4 == 1) progress.accept(0.60 * (pts - startUs) / (endUs - startUs));
                    }
                }
                if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) break;
            } finally { codec.releaseOutputBuffer(index, false); }
        }
        long otherNs = System.nanoTime() - began - feedNs - outputWaitNs - submitNs;
        Log.i("CubeReview", "Frame loop: frames=" + count + " codecFeedMs=" + feedNs / 1_000_000
            + " codecOutputWaitMs=" + outputWaitNs / 1_000_000 + " submitMs=" + submitNs / 1_000_000
            + " imageReleaseProgressOtherMs=" + otherNs / 1_000_000);
        if (count == 0) throw new IllegalStateException("Video contains no frames");
        return count;
    }

    String beginCapture(AssetManager assets, Preparation preparation) {
        handle = create(assets, preparation.take(), "", "en", 30, 0, 1, false, preparation.directory);
        return centerKey(handle, "");
    }

    long endCapture(boolean keep) {
        if (handle == 0) return 0;
        try { return keep ? seal(handle) : 0; }
        finally { destroy(handle); handle = 0; }
    }

    // Encoded samples handed to the live decoder use the exact timestamps written to the MP4.
    private static int[] movieTicks(MediaExtractor input, double start, double end, double fps) {
        long from = Math.round(start * 1e6), until = Math.round(end * 1e6);
        input.seekTo(from, MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
        ArrayList<Long> timestamps = new ArrayList<>();
        for (long pts = input.getSampleTime(); pts >= 0; pts = input.getSampleTime()) {
            // A keyframe after the selection bounds any preceding reordered B frames.
            if (pts >= until && (input.getSampleFlags() & MediaExtractor.SAMPLE_FLAG_SYNC) != 0) break;
            if (pts >= from && pts < until) timestamps.add(pts);
            if (!input.advance()) break;
        }
        timestamps.sort(null);
        SampleClock clock = new SampleClock(fps);
        return timestamps.stream().mapToInt(clock::select).filter(tick -> tick >= 0).toArray();
    }

    JSObject run(AssetManager assets, Preparation preparation, ReviewCaptureFits capture, File file, double fps, double start, double end, JSObject crop,
                 JSObject transform, String scramble, String language, DoubleConsumer progress) throws Exception {
        long began = SystemClock.elapsedRealtime();
        File replay = replayFile(file);
        replay.delete();
        boolean tracing = false;
        MediaExtractor input = new MediaExtractor();
        try {
            checkActive();
            Transform userTransform = parseTransform(transform);
            input.setDataSource(file.getPath());
            MediaFormat format = selectVideo(input);
            int rotation = number(format, MediaFormat.KEY_ROTATION, 0);
            format.setInteger(MediaFormat.KEY_ROTATION, 0);
            format.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible);
            long created = create(assets, preparation.take(), scramble, language, fps, start, end, true, preparation.directory);
            synchronized (this) { handle = created; checkActive(); }
            long ready = SystemClock.elapsedRealtime();
            int uprightWidth = format.getInteger(rotation % 180 == 0 ? MediaFormat.KEY_WIDTH : MediaFormat.KEY_HEIGHT);
            int uprightHeight = format.getInteger(rotation % 180 == 0 ? MediaFormat.KEY_HEIGHT : MediaFormat.KEY_WIDTH);
            int width = userTransform.swapsDimensions() ? uprightHeight : uprightWidth;
            int height = userTransform.swapsDimensions() ? uprightWidth : uprightHeight;
            Rect area = region(mapCropToTransformed(crop, userTransform), width, height);
            long cached = capture == null || crop != null || !userTransform.isIdentity()
                || !capture.compatible(uprightWidth, uprightHeight, centerKey(handle, scramble))
                ? 0 : capture.sealed();
            JSObject meta = new JSObject().put("platform", "Android").put("system", android.os.Build.VERSION.RELEASE)
                .put("version", BuildConfig.VERSION_NAME).put("build", BuildConfig.VERSION_CODE)
                .put("captureCache", cached != 0).put("language", language).put("rotation", rotation)
                .put("size", new org.json.JSONArray(new int[]{width, height}))
                .put("crop", new org.json.JSONArray(new int[]{area.left, area.top, area.width(), area.height()}));
            beginReplay(handle, replay.getPath(), meta.toString());
            tracing = true;
            int[] ticks = cached == 0 ? null : movieTicks(input, start, end, fps);
            Set<Integer> repairTicks = null;
            double decodeStart = start, decodeEnd = end;
            if (ticks != null) {
                if (ticks.length == 0) throw new IllegalStateException("Video contains no frames");
                repairTicks = new HashSet<>();
                java.util.NavigableSet<Integer> missing = new java.util.TreeSet<>();
                int[] movieTicks = ticks.clone();
                for (int i = 0; i < ticks.length; i++) {
                    int tick = ticks[i];
                    // The MP4 time base can round a camera presentation timestamp by one millisecond.
                    if (capture.contains(tick)) continue;
                    if (capture.contains(tick - 1)) ticks[i] = tick - 1;
                    else if (capture.contains(tick + 1)) ticks[i] = tick + 1;
                    else missing.add(tick);
                }
                capturePreview(handle, cached, ticks, area.width(), area.height());
                Log.i("CubeReview", "Recorded fits reused " + (ticks.length - missing.size()) + "/" + ticks.length);
                if (!missing.isEmpty()) {
                    // The fitter uses neighboring poses across a 180 ms window. Recover only that context
                    // around gaps. The native merge gives every original captured fit precedence.
                    for (int tick : movieTicks) {
                        Integer next = missing.ceiling(tick - 200);
                        if (next != null && next <= tick + 200) repairTicks.add(tick);
                    }
                    decodeStart = Math.max(start, (java.util.Collections.min(repairTicks) - 1) / 1000.0);
                    decodeEnd = Math.min(end, (java.util.Collections.max(repairTicks) + 1) / 1000.0);
                }
            }
            int frames = 0;
            if (repairTicks == null || !repairTicks.isEmpty()) {
                MediaCodec decoder = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME));
                try {
                    decoder.configure(format, null, null, 0);
                    decoder.start();
                    frames = decode(input, decoder, rotation, userTransform, fps, decodeStart, decodeEnd, crop, progress, repairTicks);
                } finally { decoder.release(); }
            }
            long detected = SystemClock.elapsedRealtime();
            if (cached != 0) Log.i("CubeReview", "Recorded review entering search in " + (detected-began) + " ms; repaired=" + frames);
            progress.accept(0.62);
            checkActive();
            if (preparation != null) preparation.keepForRetry(handle);
            JSObject result = new JSObject(new String(finish(handle, cached, ticks, area.width(), area.height(), frames > 0), StandardCharsets.UTF_8));
            checkActive();
            JSObject report = result.getJSObject("diagnostic", new JSObject());
            report.put("replayAvailable", endReplay(handle, report.toString()));
            tracing = false;
            result.put("diagnostic", report);
            String error = result.optString("error");
            if (!error.isEmpty()) throw new Failure(error.equals("state_limit") ? "review_search_limit" : error, result.getJSObject("diagnostic"));
            result.remove("error");
            long done = SystemClock.elapsedRealtime();
            Log.i("CubeReview", "Native result: frames=" + frames + " totalMs=" + (done-began) + " setupMs=" + (ready-began)
                + " framesMs=" + (detected-ready) + " finishMs=" + (done-detected));
            progress.accept(1);
            return result;
        } finally {
            input.release();
            if (tracing) endReplay(handle, "{}");
            synchronized (this) { if (handle != 0) { destroy(handle); handle = 0; } }
        }
    }
}
