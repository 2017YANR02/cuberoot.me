import { ALL_FORMATS, AudioBufferSink, AudioBufferSource, BlobSource, BufferTarget, CanvasSink,
  CanvasSource, getFirstEncodableAudioCodec, Input, Mp4OutputFormat, Output } from 'mediabunny';
import { audioBlockWindows, frameSampleTime, scheduleRoomAudio } from './timing';
import { bestAttempt, bounds, filmTableKey, formats, roundFrames, type Project } from './project';
import { filmLayout, simulated } from './simulation';
import { filmCube, type FilmCube } from './cube';
import { makePainter, type Artwork } from './paint';

type Span = ReturnType<typeof roundFrames>[number];
const rate = 48000;

// Render bounded blocks on one sample clock, including silent holds. Source clips
// can have different sample rates, channel counts or no audio at all.
async function sound(input: Input, audio: AudioBufferSource, span: Span, fps: number, signal: AbortSignal, cube?: FilmCube) {
  const track = await input.getPrimaryAudioTrack();
  const sink = track && new AudioBufferSink(track);
  const length = Math.round(span.count * rate / fps);
  for (let offset = 0; offset < length; offset += rate * 8) {
    signal.throwIfAborted();
    const ctx = new OfflineAudioContext(2, Math.min(length - offset, rate * 8), rate);
    const start = span.from + offset / rate;
    const end = Math.min(span.to, start + ctx.length / rate);
    const original = ctx.createGain();
    if (cube && 'sound' in cube) {
      // Phone clips often end a few frames after the stop. Fade the room
      // recording into the simulated table resonance across the cut.
      scheduleRoomAudio(original.gain, span.to - start);
      cube.sound(ctx, start, start + ctx.length / rate);
    }
    original.connect(ctx.destination);
    if (track && sink && start < end) {
      for (const window of audioBlockWindows(span.clip.source.timeline, track.number, start, end)) {
        for await (const { buffer, timestamp } of sink.buffers(window.start, window.end)) {
          signal.throwIfAborted();
          const a = Math.max(timestamp, window.start);
          const b = Math.min(timestamp + buffer.duration, window.end);
          if (a >= b) continue;
          const node = ctx.createBufferSource();
          node.buffer = buffer;
          node.connect(original);
          node.start(window.blockOffset + (a - window.start), a - timestamp, b - a);
        }
      }
    }
    await audio.add(await ctx.startRendering());
  }
}

function* sampleTimes(span: Span, fps: number, firstTimestamp: number) {
  const timeline = span.clip.source.timeline;
  for (let i = 0; i < span.count; i++) {
    const t = Math.min(span.from + i / fps, span.to - .00001);
    yield frameSampleTime(timeline, t, firstTimestamp);
  }
}

export async function exportRound(project: Project, art: Artwork, signal: AbortSignal,
  progress: (percent: number) => void) {
  const fps = project.clips.some(c => (c.source.timeline?.fps ?? 0) > 35) ? 60 : 30;
  const spans = roundFrames(project, fps);
  if (spans.length !== formats[project.format] || spans.some(s => !s.ready)) throw new Error('Incomplete round');
  const total = spans.reduce((n, s) => n + s.count, 0);
  const paint = makePainter(project, art);
  const { width, height, landscape } = filmLayout(project);
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target });
  const video = new CanvasSource(canvas, { codec: 'avc', bitrate: 8_000_000 });
  output.addVideoTrack(video, { frameRate: fps });
  const inputs = new Map<File, Input>();
  try {
    for (const { clip: { source: { file } } } of spans) {
      if (!inputs.has(file)) inputs.set(file, new Input({ formats: ALL_FORMATS, source: new BlobSource(file) }));
    }
    const withAudio = !project.mute && (project.clips.some(simulated)
      || (await Promise.all([...inputs.values()].map(i => i.getPrimaryAudioTrack()))).some(Boolean));
    const codec = withAudio && await getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: rate });
    if (withAudio && !codec) throw new Error('Missing audio encoder');
    const audio = codec ? new AudioBufferSource({ codec, bitrate: 160000 }) : null;
    if (audio) output.addAudioTrack(audio);
    signal.throwIfAborted();
    await output.start();
    for (const [index, span] of spans.entries()) {
      const input = inputs.get(span.clip.source.file)!;
      const track = await input.getPrimaryVideoTrack();
      if (!track) throw new Error('Missing video');
      const sink = new CanvasSink(track, { poolSize: 2 });
      const firstTimestamp = span.clip.source.timeline ? 0 : await track.getFirstTimestamp();
      const cube = await filmCube(span.clip, signal, filmTableKey(project), landscape);
      const pictures = async () => {
        let i = 0;
        for await (const frame of sink.canvasesAtTimestamps(sampleTimes(span, fps, firstTimestamp))) {
          signal.throwIfAborted();
          if (!frame) throw new Error('Missing frame');
          paint(ctx, frame.canvas, index, span.from + i / fps, cube);
          await video.add((span.first + i) / fps, 1 / fps);
          progress(Math.floor(99 * (span.first + ++i) / total));
        }
        if (i !== span.count) throw new Error('Incomplete video');
      };
      try {
        await Promise.all([pictures(), audio && sound(input, audio, span, fps, signal, cube)]);
      } finally { cube?.dispose(); }
    }
    signal.throwIfAborted();
    video.close();
    audio?.close();
    await output.finalize();
    signal.throwIfAborted();
    if (!target.buffer) throw new Error('Missing output');
    return new Blob([target.buffer], { type: 'video/mp4' });
  } catch (error) {
    if (output.state === 'started') await output.cancel().catch(() => {});
    throw error;
  } finally {
    for (const input of inputs.values()) input.dispose();
  }
}

// Use a frame from the fastest successful solve, with the whole round's
// final scoreboard. Never bake the end result into the opening video frame.
export async function exportCover(project: Project, art: Artwork, signal: AbortSignal) {
  const index = bestAttempt(project.clips);
  const clip = project.clips[index];
  const { start, stop, ready } = bounds(clip, index === project.clips.length - 1);
  if (!ready) throw new Error('Missing solve');
  const { file, timeline } = clip.source;
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) throw new Error('Missing video');
    const sink = new CanvasSink(track);
    const time = (start + stop) / 2;
    const frame = await sink.getCanvas(frameSampleTime(timeline, time, timeline ? 0 : await track.getFirstTimestamp()));
    signal.throwIfAborted();
    if (!frame) throw new Error('Missing frame');
    const { width, height, landscape } = filmLayout(project);
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const cube = simulated(clip) ? await filmCube(clip, signal, filmTableKey(project), landscape) : undefined;
    try {
      makePainter(project, art)(canvas.getContext('2d')!, frame.canvas, index, time, cube, true);
    } finally { cube?.dispose(); }
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      blob => blob ? resolve(blob) : reject(new Error('Missing cover')), 'image/jpeg', .95));
  } finally { input.dispose(); }
}
