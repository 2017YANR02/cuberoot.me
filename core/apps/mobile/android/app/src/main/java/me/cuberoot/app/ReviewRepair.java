package me.cuberoot.app;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.IntPredicate;

/** A movie tick either restores the live tracker or needs a new fit, never both. */
final class ReviewRepair {
    static final class Window {
        final double start, end;
        Window(double start, double end) { this.start = start; this.end = end; }
    }

    final int[] replayTicks;
    final Map<Integer, Integer> matches = new HashMap<>();
    final Set<Integer> missing = new HashSet<>();
    final List<Window> windows = new ArrayList<>();

    private static int match(int tick, IntPredicate hasFit) {
        if (hasFit.test(tick)) return tick;
        if (tick > 0 && hasFit.test(tick - 1)) return tick - 1;
        return hasFit.test(tick + 1) ? tick + 1 : -1;
    }

    ReviewRepair(List<Long> timestamps, double fps, double start, double end, IntPredicate hasFit) {
        timestamps.sort(null); // Decode order can differ from presentation order.
        List<Integer> selected = new ArrayList<>();
        long previousBucket = -1;
        for (long pts : timestamps) {
            int tick = ReviewSampling.tick(pts);
            long bucket = ReviewSampling.bucket(pts, fps);
            // Prefer a later frame in the same bucket if the first did not reach the live fitter.
            if (bucket == previousBucket && matches.containsKey(selected.get(selected.size() - 1))) continue;
            int match = match(tick, hasFit);
            if (bucket != previousBucket) selected.add(tick);
            else if (match >= 0) selected.set(selected.size() - 1, tick);
            if (match >= 0) matches.put(tick, match);
            previousBucket = bucket;
        }

        replayTicks = new int[selected.size()];
        for (int i = 0; i < selected.size(); i++) {
            int tick = selected.get(i);
            replayTicks[i] = matches.getOrDefault(tick, tick);
            if (matches.containsKey(tick)) continue;
            missing.add(tick);
            // Include tracker context around the fitter's 180 ms neighborhood, as on iOS.
            double from = Math.max(start, (tick - 200) / 1000.0);
            double until = Math.min(end, (tick + 200) / 1000.0);
            int last = windows.size() - 1;
            if (last >= 0 && windows.get(last).end >= from) {
                windows.set(last, new Window(windows.get(last).start, until));
            } else windows.add(new Window(from, until));
        }
    }
}
