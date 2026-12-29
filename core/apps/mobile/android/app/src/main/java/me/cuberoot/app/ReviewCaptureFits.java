package me.cuberoot.app;

import android.content.Context;
import android.content.res.AssetManager;
import android.os.Build;
import android.os.PerformanceHintManager;
import android.os.Process;
import android.media.Image;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaFormat;
import android.util.Log;
import java.nio.ByteBuffer;
import java.util.ArrayDeque;
import java.util.HashSet;
import java.util.concurrent.Executor;

/** The recorder owns the file. This worker consumes a bounded, independent copy of its encoded samples. */
final class ReviewCaptureFits {
    private static final int MAX_PENDING_BYTES = 8 << 20;
    private static final int MAX_PENDING_SAMPLES = 240;
    private static final class Sample {
        final byte[] data;
        final long pts;
        final int flags;
        Sample(byte[] data, long pts, int flags) { this.data = data; this.pts = pts; this.flags = flags; }
    }
    private final Context context;
    ReviewCaptureFits(Context context) { this.context = context.getApplicationContext(); }

    private final ArrayDeque<Sample> pending = new ArrayDeque<>();
    private final HashSet<Integer> fitted = new HashSet<>();
    private int pendingBytes, width, height;
    private boolean ended, closed;
    private long capture;
    private volatile int processed;
    private volatile double frameRate;
    private String colors;
    private ReviewEngine warmed;

    synchronized void offer(ByteBuffer bytes, long pts, int flags) {
        if (ended || closed) return;
        // A decoder cannot skip arbitrary H.264 packets. Seal this prefix and recover the tail from the file.
        if (pending.size() >= MAX_PENDING_SAMPLES || pendingBytes + bytes.remaining() > MAX_PENDING_BYTES) {
            finishInput(); return;
        }
        byte[] copy = new byte[bytes.remaining()];
        bytes.duplicate().get(copy);
        pending.addLast(new Sample(copy, pts, flags));
        pendingBytes += copy.length;
        notifyAll();
    }

    synchronized void finishInput() {
        if (!ended) Log.i("CubeReview", "Camera analysis at input end: processed=" + processed + " queued=" + pending.size());
        ended = true; notifyAll();
    }
    private synchronized Sample next() throws InterruptedException {
        while (!closed && !ended && pending.isEmpty()) wait();
        if (closed || pending.isEmpty()) return null;
        Sample s = pending.removeFirst();
        pendingBytes -= s.data.length;
        return s;
    }
    synchronized void close(Executor worker) {
        if (closed) return;
        closed = true;
        pending.clear();
        pendingBytes = 0;
        notifyAll();
        worker.execute(() -> {
            if (warmed != null) { warmed.endCapture(false); warmed = null; }
            if (capture != 0) { ReviewEngine.freeCapture(capture); capture = 0; }
        });
    }
    boolean compatible(int w, int h, String key) { return w == width && h == height && key.equals(colors); }
    double frameRate() { return frameRate; }
    long sealed() { return capture; }
    boolean contains(int tick) { return fitted.contains(tick); }

    // Called on the serial review executor while the user frames the shot.
    void prepare(AssetManager assets, ReviewEngine.Preparation preparation) {
        synchronized (this) { if (closed) return; }
        ReviewEngine engine = new ReviewEngine();
        try {
            colors = engine.beginCapture(assets, preparation);
            warmed = engine;
        } catch (RuntimeException e) {
            engine.endCapture(false);
            Log.w("CubeReview", "Camera analysis preparation will retry at recording start", e);
        }
    }
    void start(Executor worker, AssetManager assets, ReviewEngine.Preparation preparation, MediaFormat encoded, int rotation, double fps) {
        this.frameRate = fps;
        worker.execute(() -> {
            ReviewEngine engine = warmed != null ? warmed : new ReviewEngine();
            boolean prepared = warmed != null;
            warmed = null;
            MediaCodec decoder = null;
            boolean ok = false;
            PerformanceHintManager.Session hint = null;
            try {
                synchronized (this) { if (closed) return; }
                if (!prepared) colors = engine.beginCapture(assets, preparation);
                width = encoded.getInteger(rotation % 180 == 0 ? MediaFormat.KEY_WIDTH : MediaFormat.KEY_HEIGHT);
                height = encoded.getInteger(rotation % 180 == 0 ? MediaFormat.KEY_HEIGHT : MediaFormat.KEY_WIDTH);
                String mime = encoded.getString(MediaFormat.KEY_MIME);
                decoder = MediaCodec.createDecoderByType(mime);
                encoded.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible);
                encoded.setInteger(MediaFormat.KEY_ROTATION, 0);
                decoder.configure(encoded, null, null, 0);
                decoder.start();
                if (Build.VERSION.SDK_INT >= 31) {
                    PerformanceHintManager manager = context.getSystemService(PerformanceHintManager.class);
                    if (manager != null) hint = manager.createHintSession(new int[]{Process.myTid()}, 1_000_000_000L / 30);
                }
                MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
                boolean eos = false;
                ReviewSampling.SampleClock clock = new ReviewSampling.SampleClock(fps);
                while (true) {
                    synchronized (this) { if (closed) return; }
                    if (!eos) {
                        int slot = decoder.dequeueInputBuffer(1000);
                        if (slot >= 0) {
                            Sample s = next();
                            eos = s == null;
                            if (!eos) decoder.getInputBuffer(slot).put(s.data);
                            decoder.queueInputBuffer(slot, 0, eos ? 0 : s.data.length, eos ? 0 : s.pts,
                                eos ? MediaCodec.BUFFER_FLAG_END_OF_STREAM : s.flags);
                        }
                    }
                    int index = decoder.dequeueOutputBuffer(info, 1000);
                    if (index < 0) continue;
                    try {
                        int tick = info.size > 0 ? clock.select(info.presentationTimeUs) : -1;
                        if (tick >= 0) try (Image image = decoder.getOutputImage(index)) {
                            long began = System.nanoTime();
                            if (image == null || !engine.submit(image, decoder.getOutputFormat(index), rotation, null, tick)) return;
                            if (Build.VERSION.SDK_INT >= 31 && hint != null) hint.reportActualWorkDuration(System.nanoTime() - began);
                            fitted.add(tick);
                            processed = fitted.size();
                        }
                        if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) break;
                    } finally { decoder.releaseOutputBuffer(index, false); }
                }
                ok = true;
            } catch (Exception e) { Log.w("CubeReview", "Camera analysis will recover from the recorded file", e); }
            finally {
                if (Build.VERSION.SDK_INT >= 31 && hint != null) hint.close();
                if (decoder != null) decoder.release();
                long sealed = engine.endCapture(ok);
                synchronized (this) {
                    finishInput();
                    pending.clear(); pendingBytes = 0;
                    if (closed && sealed != 0) ReviewEngine.freeCapture(sealed); else capture = sealed;
                }
                Log.i("CubeReview", "Camera analysis sealed " + fitted.size() + " frames");
            }
        });
    }
}
