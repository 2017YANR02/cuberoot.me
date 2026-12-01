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
import java.util.concurrent.CancellationException;
import java.util.function.DoubleConsumer;

final class ReviewEngine {
    static { System.loadLibrary("cube_review"); }
    private static native long prepare(AssetManager assets);
    private static native void discard(long prepared);
    private static native long create(AssetManager assets, long prepared, String scramble, String language, double fps, double start, double end);
    private static native boolean frame(long handle, ByteBuffer y, int yr, int yp, ByteBuffer u, int ur, int up,
        ByteBuffer v, int vr, int vp, int width, int height, int left, int top, int rotation, int standard, int range,
        int x, int cropY, int w, int h, int tick);
    private static native String takePreview(long handle);
    private static native byte[] finish(long handle);
    private static native void stop(long handle);
    private static native void destroy(long handle);
    private volatile boolean cancelled;
    private long handle;

    // Native models are owned exclusively by the review executor, including disposal.
    static final class Preparation {
        private long models;
        private volatile boolean cancelled;
        void load(AssetManager assets) {
            if (cancelled) return;
            try { models = prepare(assets); }
            catch (RuntimeException e) { Log.w("CubeReview", "Model preparation will retry on reconstruction", e); }
        }
        long take() { long result = models; models = 0; return result; }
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

    private boolean submit(Image image, MediaFormat output, int rotation, JSObject crop, int tick) {
        Rect bounds = image.getCropRect();
        boolean swap = rotation == 90 || rotation == 270;
        Rect area = region(crop, swap ? bounds.height() : bounds.width(), swap ? bounds.width() : bounds.height());
        Image.Plane[] p = image.getPlanes();
        return frame(handle, p[0].getBuffer().slice(), p[0].getRowStride(), p[0].getPixelStride(),
            p[1].getBuffer().slice(), p[1].getRowStride(), p[1].getPixelStride(),
            p[2].getBuffer().slice(), p[2].getRowStride(), p[2].getPixelStride(),
            bounds.width(), bounds.height(), bounds.left, bounds.top, rotation,
            number(output, MediaFormat.KEY_COLOR_STANDARD, MediaFormat.COLOR_STANDARD_BT601_NTSC),
            number(output, MediaFormat.KEY_COLOR_RANGE, MediaFormat.COLOR_RANGE_LIMITED),
            area.left, area.top, area.width(), area.height(), tick);
    }

    private int decode(MediaExtractor input, MediaCodec codec, int rotation, double fps, double start, double end,
                       JSObject crop, DoubleConsumer progress) {
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        long startUs = Math.round(start * 1e6), endUs = Math.round(end * 1e6);
        input.seekTo(startUs, MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
        long origin = -1, lastBucket = -1;
        int count = 0, lastTick = -1;
        boolean inputDone = false;
        while (true) {
            checkActive();
            if (!inputDone) {
                int slot = codec.dequeueInputBuffer(1000);
                if (slot >= 0) {
                    int bytes = input.readSampleData(codec.getInputBuffer(slot), 0);
                    inputDone = bytes < 0;
                    codec.queueInputBuffer(slot, 0, Math.max(0, bytes), inputDone ? 0 : input.getSampleTime(),
                        inputDone ? MediaCodec.BUFFER_FLAG_END_OF_STREAM : 0);
                    if (!inputDone) input.advance();
                }
            }
            int index = codec.dequeueOutputBuffer(info, 1000);
            if (index < 0) continue;
            try {
                long pts = info.presentationTimeUs;
                if (pts >= endUs) break;
                if (info.size > 0 && pts >= startUs) {
                    if (origin < 0) origin = pts;
                    long bucket = (pts - origin) * 30 / 1000000;
                    int tick = (int)((pts + 500) / 1000);
                    if (tick > lastTick && (fps <= 30.001 || bucket > lastBucket)) {
                        lastBucket = bucket;
                        lastTick = tick;
                        try (Image image = codec.getOutputImage(index)) {
                            if (image == null) throw new IllegalStateException("Decoder has no video image");
                            count++;
                            if (!submit(image, codec.getOutputFormat(index), rotation, crop, tick)) break;
                        }
                        if (count % 4 == 1) progress.accept(0.60 * (pts - startUs) / (endUs - startUs));
                    }
                }
                if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) break;
            } finally { codec.releaseOutputBuffer(index, false); }
        }
        if (count == 0) throw new IllegalStateException("Video contains no frames");
        return count;
    }

    JSObject run(AssetManager assets, Preparation preparation, File file, double fps, double start, double end, JSObject crop,
                 String scramble, String language, DoubleConsumer progress) throws Exception {
        long began = SystemClock.elapsedRealtime();
        MediaExtractor input = new MediaExtractor();
        try {
            checkActive();
            input.setDataSource(file.getPath());
            MediaFormat format = selectVideo(input);
            int rotation = number(format, MediaFormat.KEY_ROTATION, 0);
            format.setInteger(MediaFormat.KEY_ROTATION, 0);
            format.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible);
            long created = create(assets, preparation.take(), scramble, language, fps, start, end);
            synchronized (this) { handle = created; checkActive(); }
            long ready = SystemClock.elapsedRealtime();
            int frames;
            MediaCodec decoder = MediaCodec.createDecoderByType(format.getString(MediaFormat.KEY_MIME));
            try {
                decoder.configure(format, null, null, 0);
                decoder.start();
                frames = decode(input, decoder, rotation, fps, start, end, crop, progress);
            } finally { decoder.release(); }
            long detected = SystemClock.elapsedRealtime();
            progress.accept(0.62);
            checkActive();
            JSObject result = new JSObject(new String(finish(handle), StandardCharsets.UTF_8));
            checkActive();
            String error = result.optString("error");
            if (!error.isEmpty()) throw new IllegalStateException(error.equals("state_limit") ? "review_search_limit" : error);
            result.remove("error");
            long done = SystemClock.elapsedRealtime();
            Log.i("CubeReview", "Native result: frames=" + frames + " totalMs=" + (done-began) + " setupMs=" + (ready-began)
                + " framesMs=" + (detected-ready) + " finishMs=" + (done-detected));
            progress.accept(1);
            return result;
        } finally {
            input.release();
            synchronized (this) { if (handle != 0) { destroy(handle); handle = 0; } }
        }
    }
}
