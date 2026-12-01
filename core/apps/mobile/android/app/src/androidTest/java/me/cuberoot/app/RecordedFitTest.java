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
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public class RecordedFitTest {
    // Pass -e reviewClip <app-cache-filename> with a known solved video on the device.
    @Test public void liveEncodedSamplesProduceTheSameReconstructionAsTheMovie() throws Exception {
        String filename = InstrumentationRegistry.getArguments().getString("reviewClip");
        assumeNotNull(filename);
        Context app = InstrumentationRegistry.getInstrumentation().getTargetContext();
        android.app.Instrumentation instrumentation = InstrumentationRegistry.getInstrumentation();
        Activity foreground = instrumentation.startActivitySync(new Intent(app, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        File movie = new File(app.getCacheDir(), filename);
        ExecutorService worker = Executors.newSingleThreadExecutor();
        ReviewCaptureFits fits = new ReviewCaptureFits(app);
        MediaExtractor source = new MediaExtractor();
        try {
            source.setDataSource(movie.getPath());
            MediaFormat format = ReviewEngine.selectVideo(source);
            double fps = format.getInteger(MediaFormat.KEY_FRAME_RATE);
            double end = format.getLong(MediaFormat.KEY_DURATION) / 1e6;
            int rotation = ReviewEngine.number(format, MediaFormat.KEY_ROTATION, 0);
            ByteBuffer bytes = ByteBuffer.allocateDirect(format.getInteger(MediaFormat.KEY_MAX_INPUT_SIZE));
            ReviewEngine.Preparation models = new ReviewEngine.Preparation();
            worker.submit(() -> { models.load(app.getAssets()); fits.prepare(app.getAssets(), models); }).get(45, TimeUnit.SECONDS);
            fits.start(worker, app.getAssets(), models, format, rotation);
            long began = SystemClock.elapsedRealtime();
            int samples = 0;
            while (source.getSampleTime() >= 0) {
                int size = source.readSampleData(bytes, 0);
                bytes.position(0).limit(size);
                // Input order may differ from presentation order for H.264 with B frames.
                long wait = Math.round(samples * 1000 / fps) - (SystemClock.elapsedRealtime() - began);
                if (wait > 0) SystemClock.sleep(wait);
                fits.offer(bytes, source.getSampleTime(), source.getSampleFlags());
                samples++;
                bytes.clear();
                source.advance();
            }
            long stopped = SystemClock.elapsedRealtime();
            fits.finishInput();
            JSObject live = worker.submit(() -> {
                assertTrue("Sealed native fits", fits.sealed() != 0);
                return new ReviewEngine().run(app.getAssets(), models, fits, movie, fps, 0, end, null, "", "zh", value -> {});
            }).get(60, TimeUnit.SECONDS);
            android.util.Log.i("CubeReview", "Fixture stop to formula: " + (SystemClock.elapsedRealtime() - stopped) + " ms");
            JSObject fromFile = worker.submit(() -> new ReviewEngine().run(app.getAssets(), models, null, movie,
                fps, 0, end, null, "", "zh", value -> {})).get(60, TimeUnit.SECONDS);
            assertFalse(live.getString("text").isEmpty());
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
