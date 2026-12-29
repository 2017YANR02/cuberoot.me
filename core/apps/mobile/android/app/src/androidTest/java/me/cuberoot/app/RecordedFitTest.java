package me.cuberoot.app;

import static org.junit.Assert.*;
import static org.junit.Assume.assumeNotNull;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.media.MediaExtractor;
import android.media.MediaFormat;
import android.os.SystemClock;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import com.getcapacitor.JSObject;
import java.io.File;
import java.nio.ByteBuffer;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Future;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class RecordedFitTest {
    @Test public void readsTrackFrameRateWithoutAssumingIntegerMetadata() {
        MediaFormat track = new MediaFormat();
        assertEquals(30, ReviewSampling.frameRate(track), 0);
        track.setFloat(MediaFormat.KEY_FRAME_RATE, 59.94f);
        assertEquals(59.94, ReviewSampling.frameRate(track), 0.0001);
        track.setInteger(MediaFormat.KEY_FRAME_RATE, 60);
        assertEquals(60, ReviewSampling.frameRate(track), 0);
    }

    private Future<JSObject> checkPreview(ExecutorService worker, ReviewEngine engine, Callable<JSObject> review, double duration) throws Exception {
        Future<JSObject> result = worker.submit(review);
        long deadline = SystemClock.elapsedRealtime() + 60_000;
        double previous = -1, firstGrid = -1, lastGrid = -1;
        while (!result.isDone() && SystemClock.elapsedRealtime() < deadline) {
            String preview = engine.takePreview();
            if (preview != null) {
                JSObject batch = new JSObject(preview);
                org.json.JSONArray frames = batch.getJSONArray("frames");
                for (int i = 0; i < frames.length(); i++) {
                    org.json.JSONObject frame = frames.getJSONObject(i);
                    double time = frame.getDouble("timestamp");
                    assertTrue("Out-of-order preview at " + time, time > previous);
                    previous = time;
                    if (frame.getJSONArray("polygons").length() > 0) {
                        if (firstGrid < 0) firstGrid = time;
                        lastGrid = time;
                    }
                }
                if (batch.getBoolean("complete")) break;
            }
            SystemClock.sleep(60);
        }
        android.util.Log.i("CubeReview", "Fixture preview grids from " + firstGrid + " to " + lastGrid + " s");
        assertTrue("Missing opening grid", firstGrid >= 0 && firstGrid < duration / 4);
        assertTrue("Missing closing grid", lastGrid > duration - .15);
        return result;
    }

    // Pass -e reviewClip <app-cache-filename> with a known solved video on the device.
    @Test public void liveEncodedSamplesProduceTheSameReconstructionAsTheMovie() throws Exception {
        reviewFixture(false);
    }

    @Test public void recordingWithAMissingTailPreviewsBothRecordedAndRepairedGrids() throws Exception {
        reviewFixture(true);
    }

    private void reviewFixture(boolean missingTail) throws Exception {
        String filename = InstrumentationRegistry.getArguments().getString("reviewClip");
        assumeNotNull(filename);
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        android.app.Instrumentation instrumentation = InstrumentationRegistry.getInstrumentation();
        Activity foreground = instrumentation.startActivitySync(new Intent(app, WebAppActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        instrumentation.runOnMainSync(() -> {
            foreground.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            if (android.os.Build.VERSION.SDK_INT >= 27) foreground.setTurnScreenOn(true);
        });
        File movie = new File(app.getCacheDir(), filename);
        ExecutorService worker = Executors.newSingleThreadExecutor();
        ReviewCaptureFits fits = new ReviewCaptureFits(app);
        MediaExtractor source = new MediaExtractor();
        try {
            source.setDataSource(movie.getPath());
            MediaFormat format = ReviewEngine.selectVideo(source);
            double fps = ReviewSampling.frameRate(format);
            double end = format.getLong(MediaFormat.KEY_DURATION) / 1e6;
            int rotation = ReviewEngine.number(format, MediaFormat.KEY_ROTATION, 0);
            ByteBuffer bytes = ByteBuffer.allocateDirect(format.getInteger(MediaFormat.KEY_MAX_INPUT_SIZE));
            ReviewEngine.Preparation models = new ReviewEngine.Preparation();
            worker.submit(() -> { models.load(app.getAssets()); fits.prepare(app.getAssets(), models); }).get(45, TimeUnit.SECONDS);
            fits.start(worker, app.getAssets(), models, format, rotation, fps);
            long began = SystemClock.elapsedRealtime();
            int samples = 0;
            while (source.getSampleTime() >= 0) {
                int size = source.readSampleData(bytes, 0);
                bytes.position(0).limit(size);
                // Input order may differ from presentation order for H.264 with B frames.
                long wait = Math.round(samples * 1000 / fps) - (SystemClock.elapsedRealtime() - began);
                if (wait > 0) SystemClock.sleep(wait);
                // Leave the original movie intact, as when the camera fitter falls behind the encoder.
                if (!missingTail || source.getSampleTime() < (end - .5) * 1e6)
                    fits.offer(bytes, source.getSampleTime(), source.getSampleFlags());
                samples++;
                bytes.clear();
                source.advance();
            }
            long stopped = SystemClock.elapsedRealtime();
            fits.finishInput();
            ReviewEngine recorded = new ReviewEngine();
            Future<JSObject> search = checkPreview(worker, recorded, () -> {
                assertTrue("Sealed native fits", fits.sealed() != 0);
                return recorded.run(app.getAssets(), models, fits, movie, fps, 0, end, null, null, "", "zh", value -> {});
            }, end);
            JSObject live = search.get(60, TimeUnit.SECONDS);
            android.util.Log.i("CubeReview", "Fixture stop to formula: " + (SystemClock.elapsedRealtime() - stopped) + " ms");
            assertFalse(live.getString("text").isEmpty());
            if (missingTail) return;
            ReviewEngine fromLibrary = new ReviewEngine();
            JSObject fromFile = checkPreview(worker, fromLibrary, () -> fromLibrary.run(app.getAssets(), models, null, movie,
                fps, 0, end, null, null, "", "zh", value -> {}), end).get(60, TimeUnit.SECONDS);
            android.util.Log.i("CubeReview", "Fixture formula: " + live.getString("text"));
            for (String key : new String[]{"text", "scramble", "rawMoves", "timeline", "wireframes", "cubeReplay"})
                assertEquals(key, fromFile.get(key).toString(), live.get(key).toString());
        } finally {
            source.release();
            fits.close(worker);
            worker.shutdown();
            instrumentation.runOnMainSync(foreground::finish);
        }
    }
}
