package me.cuberoot.app;

import static org.junit.Assert.*;
import java.util.Arrays;
import java.util.Collections;
import org.junit.Test;

public class ReviewRepairTest {
    @Test public void mergesOnlyOverlappingOrTouchingRepairWindowsWithinSelection() {
        ReviewRepair repair = new ReviewRepair(Arrays.asList(6000000L, 150000L, 550000L, 350000L, 5900000L),
            30, .1, 6.05, tick -> tick == 350);
        assertArrayEquals(new int[]{150, 350, 550, 5900, 6000}, repair.replayTicks);
        assertEquals(4, repair.missing.size());
        assertEquals(2, repair.windows.size());
        assertEquals(.1, repair.windows.get(0).start, 0);
        assertEquals(.75, repair.windows.get(0).end, 0);
        assertEquals(5.7, repair.windows.get(1).start, 0);
        assertEquals(6.05, repair.windows.get(1).end, 0);
    }

    @Test public void millisecondNeighborsRestoreTrackingWithoutResubmittingCachedPoses() {
        ReviewRepair repair = new ReviewRepair(Arrays.asList(33000L, 67000L, 100000L),
            30, 0, 1, tick -> tick == 32 || tick == 101);
        assertArrayEquals(new int[]{32, 67, 101}, repair.replayTicks);
        assertEquals(Integer.valueOf(32), repair.matches.get(33));
        assertEquals(Integer.valueOf(101), repair.matches.get(100));
        assertEquals(Collections.singleton(67), repair.missing);
    }

    @Test public void alreadyFittedLaterFrameInSameBucketAvoidsDecoding() {
        ReviewRepair repair = new ReviewRepair(Arrays.asList(0L, 16666L, 33333L, 50000L),
            60, 0, 1, tick -> tick == 17 || tick == 33 || tick == 50);
        assertArrayEquals(new int[]{17, 33}, repair.replayTicks);
        assertTrue(repair.windows.isEmpty());
    }
}
