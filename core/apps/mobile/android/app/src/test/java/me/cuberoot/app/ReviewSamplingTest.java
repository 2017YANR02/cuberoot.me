package me.cuberoot.app;

import static org.junit.Assert.*;
import org.junit.Test;

public class ReviewSamplingTest {
    @Test public void readsBothMediaFormatNumericTypesAndRejectsInvalidRates() {
        assertEquals(60, ReviewSampling.frameRate(() -> 60, () -> { throw new AssertionError(); }), 0);
        for (float rate : new float[]{29.97f, 59.94f}) {
            assertEquals(rate, ReviewSampling.frameRate(() -> { throw new ClassCastException(); }, () -> rate), 0);
        }
        for (double invalid : new double[]{0, -1, Double.NaN, Double.POSITIVE_INFINITY}) {
            assertEquals(30, ReviewSampling.frameRate(() -> invalid, () -> invalid), 0);
        }
        assertEquals(30, ReviewSampling.frameRate(() -> { throw new ClassCastException(); },
            () -> { throw new ClassCastException(); }), 0);
    }

    @Test public void sixtyFpsSelectsEveryOtherFrameEvenWithMicrosecondTruncation() {
        ReviewSampling.SampleClock clock = new ReviewSampling.SampleClock(60);
        for (int i = 0; i < 600; i++) {
            assertEquals(i % 2 == 0 ? Math.round(i * 1000.0 / 60) : -1, clock.select(i * 1_000_000L / 60));
        }
    }

    @Test public void slowAndVariableFramesUseTheirActualTimestamps() {
        ReviewSampling.SampleClock clock = new ReviewSampling.SampleClock(29.97);
        assertEquals(17, clock.select(16666));
        assertEquals(25, clock.select(25000));
        assertEquals(-1, clock.select(25123));
        assertEquals(138, clock.select(137850));
    }
}
