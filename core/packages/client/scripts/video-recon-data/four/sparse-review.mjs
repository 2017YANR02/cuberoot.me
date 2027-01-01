/** Low-rate four-layer reader. Keep the 25 Hz internal clock while restoring
 * every original timestamp during finalize(), exactly as in reader.mjs. */
import { cropPixels } from '../../../lib/video-recon/engine/source-crop.ts';
import { previewSamples, trackingPreview } from '../../../lib/video-recon/multi/cube-preview.ts';
import { gridFrame, locateGrid } from '../../../lib/video-recon/multi/grid-observation.ts';
import { recorder } from '../../../lib/video-recon/multi/native/blocks.ts';
import { fittedGrids, observations } from './sparse-grid-pool.mjs';
import { pixelReader } from './sparse-capture.mjs';
import { cameraProfile, sustained } from './camera-profile.mjs';
import { cube } from './turns.mjs';
import { createSurvey } from './survey.ts';
import { encodeViews, geometry, inspectionWindow } from './features.mjs';
import { assert, dispose, executable, fs, prepare, saveView, signature, write } from './sparse-host.mjs';
import { reconstruct } from './search.mjs';
import { finalize } from './finalize.mjs';
import { playback } from './playback.mjs';

const root = '/job';
async function view(name, source, rect, poses, samples, progress, cache) {
  const frames = [];
  const edge = name === 'context' ? 384 : 256;
  let nextPreview = 0;
  for await (const { pixels, image } of observations(source, rect, edge)) {
    cache?.append(pixels.data);
    samples.add(pixels);
    image.time = frames.length / 25;
    let preview;
    if (performance.now() >= nextPreview) {
      const candidate = image.candidates.find(c => c.pose || c.refined);
      preview = trackingPreview(pixels, candidate?.refined ?? candidate?.pose, cube);
      if (preview) {
        preview.frame = source.first + frames.length;
        nextPreview = performance.now() + 120;
      }
    }
    frames.push(image);
    progress(frames.length, preview);
  }
  assert.equal(frames.length, source.times.length);
  return pack(name, frames, poses);
}

async function pack(name, frames, poses, directory = root, refineInk) {
  const parts = recorder(4 * 1024 ** 2);
  const loc = locateGrid(frames);
  const fitted = await fittedGrids(frames, loc);
  const result = encodeViews(frames, name, loc, fitted, refineInk, (bytes, record) => {
    parts.append(bytes);
    if (record && poses) poses.append(bytes);
  });
  const binary = parts.finish();
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await new Blob(binary.pages).arrayBuffer()));
  const info = { ...result, hash: signature(digest, 'hex') };
  saveView(directory, name, frames, binary, info);
  return info;
}

async function inspect(start, open) {
  const window = inspectionWindow(start);
  if (!window || !open) return;
  const { rate, n, from } = window;
  const recording = await open(from, from + n / rate);
  try {
    // Equivalent of the native 12 fps inspection sampler. For each output
    // timestamp keep the last camera frame rounded to that tick.
    const frames = [];
    let pending;
    for await (const image of recording.frames(undefined, 384)) {
      const limit = Math.min(n, Math.round((image.time - from) * rate));
      while (pending && frames.length < limit) {
        pending.time = from + frames.length / rate;
        frames.push(gridFrame(pending, 384, undefined, 4));
      }
      if (frames.length === n) break;
      pending = image;
    }
    if (frames.length !== n) return;
    return { ...await pack('inspection', frames), from, rate };
  } catch (error) {
    if (!error.message?.includes('Cube too small to fit')) throw error;
  } finally {
    recording.close();
  }
}

export async function review(request, source, locate, progress, openInspection, python) {
  const tic = performance.now();
  const { times: frameTimes, width, height } = source;
  const frames = frameTimes.length;
  const duration = frames / 25;
  const scramble = request.scramble.trim();
  const report = (phase, fraction, preview) => progress({ phase, fraction, frames, preview });
  let fraction = .62;
  const display = sample => report('searching', fraction,
    { ...sample, frame: source.first + frameTimes.indexOf(sample.time) });
  const wide = previewSamples(request.end - request.start, cube, display);
  const near = previewSamples(request.end - request.start, cube, display);
  let video;
  try {
    await prepare((file, reverse, line) => {
      const [index, ...fields] = line.split(' ');
      const state = fields.pop();
      const p = fields.map(Number);
      if (p.length !== 13 || !p.every(Number.isFinite) || !/^[0-5]{96}$/.test(state)) return;
      // Filtered context volumes retain the fixed camera coordinates.
      // Reproject a new moving crop into the corresponding source preview.
      let contextView = !file.endsWith('/follow.bin');
      if (!contextView && file !== '/job/follow.bin') {
        const box = video.crops.get(file)?.[index];
        if (!box) return;
        if (follow) {
          const [x, y, side] = tracked.boxes[index];
          const ratio = box[2] / side;
          p[0] = (box[0] - x) * follow.w / side + p[0] * ratio;
          p[1] = (box[1] - y) * follow.h / side + p[1] * ratio;
          p[2] *= ratio;
        } else {
          // The steady route can run before the ordinary moving crop.
          const area = crop ?? { x: 0, y: 0, width, height };
          const ratio = box[2] / 256;
          p[0] = (box[0] - area.x + p[0] * ratio) * context.w / area.width;
          p[1] = (box[1] - area.y + p[1] * ratio) * context.h / area.height;
          p[2] *= ratio * context.w / area.width;
          contextView = true;
        }
      }
      (contextView ? wide : near).observe(frameTimes[index], contextView ? context.w : follow.w, {
        x: p[0], y: p[1], scale: p[2], perspective: p[3],
        right: p.slice(4, 7), up: p.slice(7, 10), toward: p.slice(10, 13),
      }, Uint8Array.from(state, Number), reverse);
    });
    const pilot = createSurvey(0, duration);
    let time = 0;
    const select = index => {
      time = index / 25;
      return pilot.select(time);
    };
    for await (const frame of source.frames(undefined, 384, select, 'medium')) {
      frame.time = time;
      pilot.sample(frame);
      report('decoding', .01 + .03 * time / duration);
    }
    const selection = { ...pilot.finish(), first: 0, last: frames, start: 0, end: duration,
      tick: 1 / 25, display: [width, height] };
    assert.equal(selection.frames, frames);
    write('/job/selection.json', selection);
    write('/job/source.json', { start: request.start, end: request.end });
    fs.writeFileSync('/job/shape.txt', geometry());

    const records = recorder(1024 ** 2);
    const crop = cropPixels(selection.crop, width, height);
    // Reuse the RGBA frames already decoded for supplemental filters.
    // Keep long clips on the existing bounded re-decode path.
    const cache = frames * (384 ** 2 + 256 ** 2) * 4 <= 512 * 1024 ** 2;
    const contextPixels = cache ? recorder(4 * 1024 ** 2) : undefined;
    const context = await view('context', source, crop, records, wide,
      (j, sample) => report('tracking', .04 + .09 * j / frames, sample), contextPixels);
    const profile = scramble && selection.crop ? cameraProfile(frameTimes, context) : undefined;
    const moving = sustained(profile);
    const tracking = moving ? { ...selection, independentMotion: true } : selection;
    const tracked = await locate(tracking, new Uint8Array(await new Blob(records.finish().pages).arrayBuffer()));
    assert.equal(tracked.boxes.length, frames);
    write('/job/boxes.json', tracked);
    const closePixels = cache && !moving ? recorder(4 * 1024 ** 2) : undefined;
    let follow;
    const images = { selection, context, boxes: tracked.boxes, profile };
    images.loadFollow = async () => {
      if (follow) return;
      follow = images.follow = await view('follow', source, j => {
        const [x, y, side] = tracked.boxes[j];
        return { x, y, width: side, height: side };
      }, undefined, near, (j, sample) => moving
        ? report('searching', fraction, sample)
        : report('tracking', .48 + .12 * j / frames, sample), closePixels);
    };
    if (!moving) await images.loadFollow();
    if (!scramble) images.inspection = await inspect(request.start, openInspection);
    const media = { frameTimes, offset: request.start };
    const metadata = { start: request.start, end: request.end, frames, frameTimes, offset: media.offset };
    report('searching', .62);
    let completed = 0;
    video = { source, crop, context, pack, crops: new Map(),
      pixels: contextPixels && pixelReader(contextPixels.finish(), frames),
      closePixels: closePixels && pixelReader(closePixels.finish(), frames),
    };
    const proposal = await reconstruct({
      root, images, executable, frameTimes, scramble, python, video,
      threads: Math.max(1, Math.min(cache ? 4 : 3, Math.floor((navigator.hardwareConcurrency || 4) / 3))),
      log: label => {
        // The search adds more hypotheses when a pickup is ambiguous.
        // Keep advancing in long runs and reserve the last 2% for proof.
        const work = ++completed / (scramble ? 12 : 22);
        fraction = label === 'candidate' ? .96 : .62 + .34 * (1 - Math.exp(-work));
        report('searching', fraction);
      },
    });
    const { output } = await finalize(proposal, { root, viewMode: 'both', executable, media, images, metadata, tic });
    return playback(output);
  } finally {
    video?.api?.destroy();
    dispose();
  }
}
