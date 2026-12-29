package me.cuberoot.app;

import android.annotation.SuppressLint;
import android.content.res.AssetManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaCodec;
import android.media.MediaCodecInfo;
import android.media.MediaCodecList;
import android.media.MediaFormat;
import android.media.MediaMuxer;
import android.media.MediaRecorder;
import android.util.Log;
import android.util.Size;
import android.view.Surface;
import java.io.File;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.concurrent.Executor;

/** Write the camera's encoded frames to MP4 and offer the same samples to native recognition. */
final class ReviewMovieWriter {
    private static final int SAMPLE_RATE = 44100;
    private final ReviewCaptureFits fits;
    private final AssetManager assets;
    private final ReviewEngine.Preparation preparation;
    private final Executor worker;
    private final int fps;
    private volatile int rotation;
    private MediaMuxer muxer;
    private MediaCodec video, audio;
    private AudioRecord microphone;
    private Surface input;
    private Thread videoDrain, audioDrain;
    private volatile boolean stopping;
    private volatile long stopNs, firstVideoWallNs;
    private volatile Exception failure;
    private int videoTrack = -1, audioTrack = -1;
    private boolean muxing;
    private long firstVideoUs = -1;
    private int frames;
    private final ArrayList<Runnable> waiting = new ArrayList<>();
    private int waitingBytes;

    private static MediaFormat videoFormat(Size size, int fps) {
        MediaFormat format = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, size.getWidth(), size.getHeight());
        format.setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatSurface);
        format.setInteger(MediaFormat.KEY_BIT_RATE, (int) Math.min(Integer.MAX_VALUE, size.getWidth() * (long) size.getHeight() * 5 * fps / 30));
        format.setInteger(MediaFormat.KEY_FRAME_RATE, fps);
        format.setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1);
        return format;
    }

    static String encoder(MediaCodecList codecs, Size size, int fps) {
        return codecs.findEncoderForFormat(videoFormat(size, fps));
    }

    ReviewMovieWriter(File file, Size size, int fps, int rotation, boolean useMic, AssetManager assets,
                      ReviewEngine.Preparation preparation, Executor worker, ReviewCaptureFits fits) throws IOException {
        this.assets = assets; this.preparation = preparation; this.worker = worker; this.fits = fits; this.rotation = rotation; this.fps = fps;
        try {
            muxer = new MediaMuxer(file.getPath(), MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4);
            MediaFormat format = videoFormat(size, fps);
            String encoder = encoder(new MediaCodecList(MediaCodecList.REGULAR_CODECS), size, fps);
            if (encoder == null) throw new IOException("Video encoder unavailable");
            video = MediaCodec.createByCodecName(encoder);
            video.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
            input = video.createInputSurface();
            video.start();
            if (useMic) {
                try { prepareAudio(); }
                catch (IOException | RuntimeException e) {
                    releaseAudio();
                    Log.w("CubeReview", "Microphone unavailable, recording video only", e);
                }
            }
        } catch (IOException | RuntimeException e) { release(); throw e; }
    }
    Surface input() { return input; }

    /** The display turned before recording started. The muxer takes the hint until it starts. */
    synchronized void setRotation(int value) {
        if (muxer == null || muxing || videoTrack >= 0) return;
        try { muxer.setOrientationHint(value); rotation = value; }
        catch (IllegalStateException | IllegalArgumentException ignored) { }
    }

    @SuppressLint("MissingPermission") // The caller has checked the microphone grant.
    private void prepareAudio() throws IOException {
        int min = AudioRecord.getMinBufferSize(SAMPLE_RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
        microphone = new AudioRecord(MediaRecorder.AudioSource.CAMCORDER, SAMPLE_RATE, AudioFormat.CHANNEL_IN_MONO,
            AudioFormat.ENCODING_PCM_16BIT, Math.max(8192, min));
        if (microphone.getState() != AudioRecord.STATE_INITIALIZED) throw new IOException("Microphone unavailable");
        MediaFormat format = MediaFormat.createAudioFormat(MediaFormat.MIMETYPE_AUDIO_AAC, SAMPLE_RATE, 1);
        format.setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC);
        format.setInteger(MediaFormat.KEY_BIT_RATE, 96000);
        audio = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_AUDIO_AAC);
        audio.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE);
        audio.start();
    }

    void start() {
        start(rotation);
    }

    void start(int rotation) {
        this.rotation = rotation;
        muxer.setOrientationHint(rotation);
        if (microphone != null) {
            try { microphone.startRecording(); }
            catch (RuntimeException e) { releaseAudio(); }
        }
        videoDrain = new Thread(() -> drain(true), "review-video-encoder");
        videoDrain.start();
        if (audio != null) {
            audioDrain = new Thread(() -> drain(false), "review-audio-encoder");
            audioDrain.start();
        }
    }

    private synchronized void addTrack(boolean isVideo, MediaFormat format) {
        if (isVideo) {
            videoTrack = muxer.addTrack(format);
            fits.start(worker, assets, preparation, format, rotation, fps);
        } else audioTrack = muxer.addTrack(format);
        if (videoTrack >= 0 && (audio == null || audioTrack >= 0)) {
            muxer.start();
            muxing = true;
            for (Runnable write : waiting) write.run();
            waiting.clear();
            waitingBytes = 0;
        }
    }

    private synchronized void write(int track, ByteBuffer data, MediaCodec.BufferInfo info) {
        if (muxing) {
            muxer.writeSampleData(track, data, info);
            return;
        }
        // Encoders may publish their output formats in either order.
        if (waitingBytes + info.size > 4 * 1024 * 1024) throw new IllegalStateException("Encoder format timeout");
        ByteBuffer copy = ByteBuffer.allocateDirect(info.size);
        copy.put(data.duplicate()).flip();
        MediaCodec.BufferInfo meta = new MediaCodec.BufferInfo();
        meta.set(0, info.size, info.presentationTimeUs, info.flags);
        waiting.add(() -> muxer.writeSampleData(track, copy, meta));
        waitingBytes += info.size;
    }

    private void drain(boolean isVideo) {
        MediaCodec codec = isVideo ? video : audio;
        MediaCodec.BufferInfo info = new MediaCodec.BufferInfo();
        long pcmSamples = 0, firstAudioNs = 0;
        boolean inputDone = false;
        try {
            while (!stopping || System.nanoTime() - stopNs < 3_000_000_000L) {
                if (!isVideo && !inputDone) {
                    int slot = codec.dequeueInputBuffer(2000);
                    if (slot >= 0) {
                        ByteBuffer buffer = codec.getInputBuffer(slot);
                        buffer.clear();
                        int count = stopping ? 0 : microphone.read(buffer, Math.min(2048, buffer.remaining()), AudioRecord.READ_BLOCKING);
                        if (count < 0 && !stopping) throw new IOException("Microphone read failed");
                        count = Math.max(0, count);
                        if (firstAudioNs == 0) firstAudioNs = System.nanoTime() - (count / 2L) * 1_000_000_000L / SAMPLE_RATE;
                        long time = firstAudioNs / 1000 + pcmSamples * 1_000_000L / SAMPLE_RATE;
                        inputDone = stopping && count == 0;
                        codec.queueInputBuffer(slot, 0, count, time, inputDone ? MediaCodec.BUFFER_FLAG_END_OF_STREAM : 0);
                        pcmSamples += count / 2;
                    }
                }
                int slot = codec.dequeueOutputBuffer(info, isVideo ? 10000 : 1000);
                if (slot == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) { addTrack(isVideo, codec.getOutputFormat()); continue; }
                if (slot < 0) continue;
                try {
                    if (info.size > 0 && (info.flags & MediaCodec.BUFFER_FLAG_CODEC_CONFIG) == 0) {
                        ByteBuffer bytes = codec.getOutputBuffer(slot);
                        bytes.position(info.offset).limit(info.offset + info.size);
                        if (isVideo) {
                            if (firstVideoUs < 0) { firstVideoUs = info.presentationTimeUs; firstVideoWallNs = System.nanoTime(); }
                            info.presentationTimeUs -= firstVideoUs;
                            fits.offer(bytes, info.presentationTimeUs, info.flags);
                            write(videoTrack, bytes, info);
                            frames++;
                        } else if (firstVideoWallNs > 0 && info.presentationTimeUs >= firstVideoWallNs / 1000) {
                            info.presentationTimeUs -= firstVideoWallNs / 1000;
                            write(audioTrack, bytes, info);
                        }
                    }
                    if ((info.flags & MediaCodec.BUFFER_FLAG_END_OF_STREAM) != 0) return;
                } finally { codec.releaseOutputBuffer(slot, false); }
            }
            throw new IOException("Encoder did not finish");
        } catch (Exception e) { failure = e; Log.w("CubeReview", "Camera encoder failed", e); }
        finally { if (isVideo) fits.finishInput(); }
    }

    void finish() throws Exception {
        stopNs = System.nanoTime();
        stopping = true;
        try {
            try { if (videoDrain != null) video.signalEndOfInputStream(); }
            catch (RuntimeException e) { failure = e; }
            try { if (microphone != null && audioDrain != null) microphone.stop(); }
            catch (RuntimeException e) { failure = e; }
            if (videoDrain != null) videoDrain.join();
            if (audioDrain != null) audioDrain.join();
            if (failure != null) throw failure;
            if (!muxing || frames == 0) throw new IOException("No recorded video");
            muxer.stop();
        } finally { fits.finishInput(); release(); }
    }
    private void releaseAudio() {
        if (microphone != null) { microphone.release(); microphone = null; }
        if (audio != null) { audio.release(); audio = null; }
    }
    private void release() {
        if (input != null) { input.release(); input = null; }
        if (video != null) { video.release(); video = null; }
        releaseAudio();
        if (muxer != null) { muxer.release(); muxer = null; }
    }
}
