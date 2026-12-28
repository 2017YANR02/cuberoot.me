import {
  ALL_FORMATS, AudioSampleSink, AudioSampleSource, BlobSource, BufferTarget, EncodedPacketSink,
  EncodedVideoPacketSource, getFirstEncodableAudioCodec, Input, Mp4OutputFormat, Output, QUALITY_HIGH,
  VideoSample, VideoSampleSink, VideoSampleSource, type InputVideoTrack,
} from 'mediabunny';
import { checkJoinedTiming, planVideoExport } from './export-timing';
import { decodeWindows, readVideoTimeline } from './video-timeline';

interface Span { start: number; end: number; offset: number }

// Copy only whole groups of pictures. A cut between dependent pictures must
// be decoded, never rounded outwards to include footage the user removed.
async function copyPlan(track: InputVideoTrack, spans: Span[], lastEnd: number) {
  const codec = await track.getCodec();
  if (codec !== 'avc' && codec !== 'hevc') return null;
  const decoderConfig = await track.getDecoderConfig();
  if (!decoderConfig) return null;
  const packets = new EncodedPacketSink(track);
  const groups = [];
  for (const span of spans) {
    const first = await packets.getPacket(span.start + 1e-7, { verifyKeyPackets: true });
    if (first?.type !== 'key' || Math.abs(first.timestamp - span.start) > 1e-6) return null;
    const after = span.end === lastEnd ? undefined : await packets.getPacket(span.end + 1e-7, { verifyKeyPackets: true });
    if (after === null || (after && (after.type !== 'key' || Math.abs(after.timestamp - span.end) > 1e-6))) return null;
    groups.push({ first, after, span });
  }
  return { codec, decoderConfig, groups, packets };
}

export async function renderCuts(file: File, ranges: { start: number; end: number }[] | undefined,
  onProgress: (fraction: number) => void, signal: AbortSignal,
  paint?: (sample: VideoSample, movieTime: number) => HTMLCanvasElement) {
  const timeline = await readVideoTimeline(file);
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target });
  try {
    signal.throwIfAborted();
    const selected = ranges ?? [{ start: 0, end: timeline?.duration ?? await input.computeDuration() }];
    const plans = timeline && selected.map(range => planVideoExport(timeline, range));
    let duration = 0;
    const spans = (plans ?? selected).map(({ start, end }) => {
      const offset = duration - start;
      duration += end - start;
      return { start, end, offset };
    });
    const [track] = await input.getVideoTracks();
    if (!track || !(duration > 0)) throw new Error('Empty video');
    const copy = !paint && timeline?.canCopy
      ? await copyPlan(track, spans, timeline.lastEnd) : null;
    const pumps: (() => Promise<void>)[] = [];
    const metadata = { transformationMatrix: await track.getTransformationMatrix() };
    if (copy) {
      const video = new EncodedVideoPacketSource(copy.codec);
      output.addVideoTrack(video, metadata);
      pumps.push(async () => {
        for (const { first, after, span } of copy.groups) {
          for await (const packet of copy.packets.packets(first, after)) {
            signal.throwIfAborted();
            const timestamp = packet.timestamp + span.offset;
            await video.add(packet.clone({ timestamp }), { decoderConfig: copy.decoderConfig });
            onProgress(timestamp / duration);
          }
        }
        video.close();
      });
    } else {
      const sink = new VideoSampleSink(track);
      const video = new VideoSampleSource({ codec: 'avc', bitrate: QUALITY_HIGH });
      output.addVideoTrack(video, paint ? {} : metadata);
      pumps.push(async () => {
        for (const { start, end, offset } of spans) {
          for (const window of decodeWindows(timeline?.videoWindows, start, end)) {
            // Decode slightly beyond either edge for integer microsecond rounding.
            for await (const sample of sink.samples(window.start - 0.000002, window.end + 0.000002)) {
              try {
                signal.throwIfAborted();
                const pts = timeline ? timeline.movieTime(sample.timestamp) : sample.timestamp;
                if (pts === null || pts < window.start - window.shift - 1e-9 ||
                    pts >= window.end - window.shift - 1e-9) continue;
                const next = timeline ? timeline.timeAt(timeline.frameAt(pts) + 1) : pts + sample.duration;
                const timestamp = Math.max(0, pts + offset);
                const frameDuration = Math.min(end, next) - pts;
                if (paint) {
                  const frame = new VideoSample(paint(sample, pts), { timestamp, duration: frameDuration });
                  try { await video.add(frame); } finally { frame.close(); }
                } else {
                  sample.setDuration(frameDuration);
                  sample.setTimestamp(timestamp);
                  await video.add(sample);
                }
                onProgress(timestamp / duration);
              } finally { sample.close(); }
            }
          }
        }
        video.close();
      });
    }

    for (const audioTrack of await input.getAudioTracks()) {
      const codec = await getFirstEncodableAudioCodec(['aac', 'opus'], {
        numberOfChannels: await audioTrack.getNumberOfChannels(), sampleRate: await audioTrack.getSampleRate(),
      });
      if (!codec) throw new Error('Cannot encode audio');
      const sink = new AudioSampleSink(audioTrack);
      const audio = new AudioSampleSource({ codec, bitrate: QUALITY_HIGH });
      output.addAudioTrack(audio);
      pumps.push(async () => {
        for (const { start, end, offset } of spans) {
          for (const window of decodeWindows(timeline?.audioWindows[audioTrack.number - 1], start, end)) {
            for await (const sample of sink.samples(window.start, window.end)) {
              try {
                signal.throwIfAborted();
                const from = Math.max(0, Math.round((window.start - sample.timestamp) * sample.sampleRate));
                const to = Math.min(sample.numberOfFrames, Math.round((window.end - sample.timestamp) * sample.sampleRate));
                if (from >= to) continue;
                const part = sample.trim(from, to);
                try {
                  part.setTimestamp(Math.max(0, part.timestamp - window.shift + offset));
                  await audio.add(part);
                } finally { part.close(); }
              } finally { sample.close(); }
            }
          }
        }
        audio.close();
      });
    }
    signal.throwIfAborted();
    await output.start();
    await Promise.all(pumps.map(pump => pump()));
    signal.throwIfAborted();
    await output.finalize();
    if (!target.buffer) throw new Error('No video output');
    const result = new File([target.buffer], paint ? file.name.replace(/\.[^.]+$/, '') + '-sub.mp4' : 'cut.mp4', { type: 'video/mp4' });
    if (plans) checkJoinedTiming(plans, await readVideoTimeline(result));
    signal.throwIfAborted();
    onProgress(1);
    return result;
  } catch (error) {
    if (output.state === 'started') await output.cancel().catch(() => {});
    throw error;
  } finally { input.dispose(); }
}
