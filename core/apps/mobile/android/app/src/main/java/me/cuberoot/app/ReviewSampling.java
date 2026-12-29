package me.cuberoot.app;

import android.media.MediaFormat;
import java.util.function.DoubleSupplier;

/** The MP4 presentation clock is shared by recording, import and cache repair. */
final class ReviewSampling {
    private ReviewSampling() {}

    static double frameRate(MediaFormat format) {
        String key = MediaFormat.KEY_FRAME_RATE;
        if (!format.containsKey(key)) return 30;
        return frameRate(() -> format.getInteger(key), () -> format.getFloat(key));
    }

    // MediaFormat.getNumber isn't available on Android 8 and 9.
    static double frameRate(DoubleSupplier integer, DoubleSupplier floating) {
        double rate;
        try {
            try { rate = integer.getAsDouble(); }
            catch (ClassCastException notInteger) { rate = floating.getAsDouble(); }
        } catch (ClassCastException | NullPointerException invalidField) {
            return 30;
        }
        return Double.isFinite(rate) && rate > 0 ? rate : 30;
    }

    static int tick(long ptsUs) { return (int)((ptsUs + 500) / 1000); }

    // As in iOS ReviewSampling, add 0.0001 of a bucket before flooring.
    // E.g. 33333 us belongs to bucket 1 despite the truncated microsecond.
    static long bucket(long ptsUs, double fps) {
        return fps > 30.001 ? (ptsUs * 30 + 100) / 1_000_000 : tick(ptsUs);
    }

    static final class SampleClock {
        private final double fps;
        private long lastBucket = -1;
        SampleClock(double fps) { this.fps = fps; }
        int select(long ptsUs) {
            long current = bucket(ptsUs, fps);
            if (current <= lastBucket) return -1;
            lastBucket = current;
            return tick(ptsUs);
        }
    }
}
