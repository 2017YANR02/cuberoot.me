import { trackingPacket } from './tracking-preview';
import { previewPixels } from '../cube-preview';
import { cubeGeometry } from '../cube-geometry';
import { openBlocks, recorder, type Blocks } from './blocks';
import { motionQueue } from './flow';
import { createJpeg } from './jpeg';
import { createFlow, ImageOps, loadVision } from './vision';
import { loadKernel } from './kernel';
import { Observations } from './observations';
import { Survey, type Selection, type Track } from './survey';
export type { Plan } from './trials';
import { hasWebGpuAdapter } from '../../engine/runtime-config';
import { loadModelBytes } from '../../engine/model-cache';
import type { PixelCrop } from '../../engine/source-crop';
import type { DetectorInput } from '../../engine/detector';
import { createVideoWorker, VIDEO_RECON_ASSETS } from '../../engine/worker-assets';
import type { CubePreview, MultiProgress, PixelFrame } from '../types';
import type { Recording } from './source';

export const base = new URL(VIDEO_RECON_ASSETS, self.location.href).href;
export const nxn = base + 'nxn/';
export type Progress = (progress: MultiProgress) => void;

export async function loadCamera() {
  const [kernel, cv, response] = await Promise.all([loadKernel(), loadVision(), fetch(base + 'models/detector.json')]);
  if (!response.ok) throw Error('Missing detector manifest');
  const { bbox } = await response.json();
  const { bytes } = await loadModelBytes(base, bbox, () => {});
  const images = new ImageOps(cv);
  return { kernel, images, bytes, threshold: Number(bbox.threshold), motion: () => createFlow(images) };
}
export type Camera = Awaited<ReturnType<typeof loadCamera>>;

function samples(source: Recording, stride = 1) {
  let due = 0;
  const puzzle = cubeGeometry(source.order);
  return (reader: Pick<Survey, 'preview'>, index: number) => {
    if (!reader.preview || performance.now() < due) return;
    due = performance.now() + 200;
    try {
      const data = reader.preview(index, source.times[index * stride]);
      if (data) return trackingPacket(data, puzzle, source.first);
    } catch {
      /* A missing preview does not invalidate the observation. */
    }
  };
}

type SurveyOptions = 'opencv' | { selection: Selection; previewCrop?: PixelCrop };

// A bounded, ordered pool. Use transferable tensors and never
// keep full-resolution frames pending while a slower prediction finishes.
export function locate(camera: Camera, source: Recording, progress: Progress, options?: 'opencv'): Promise<Track>;
export function locate(
  camera: Camera,
  source: Recording,
  progress: Progress,
  options: Exclude<SurveyOptions, 'opencv'>,
): Promise<{ boxes: [number, number, number][]; medianWidth: number }>;
export async function locate(camera: Camera, source: Recording, progress: Progress, options?: SurveyOptions) {
  if (await hasWebGpuAdapter(navigator.gpu)) {
    try {
      return await surveyCube(camera, source, progress, true, options);
    } catch (error) {
      if (!(error instanceof DetectorFailure)) throw error;
    }
  }
  return surveyCube(camera, source, progress, false, options);
}

class DetectorFailure extends Error {}
async function surveyCube(
  camera: Camera,
  source: Recording,
  progress: Progress,
  gpu: boolean,
  options?: SurveyOptions,
) {
  const { times, fps, width, height } = source;
  const sparse = options === 'opencv' ? undefined : options;
  const jpeg = sparse ? undefined : await createJpeg();
  const survey = new Survey(
    camera.images,
    camera.kernel,
    { width, height, fps },
    times,
    camera.threshold,
    jpeg,
    sparse?.selection,
    options === 'opencv',
  );
  const { stride, width: w, height: h } = survey;
  type Lane = { worker: Worker; failed: boolean; receive?: (values?: Float32Array) => void };
  const workers: Lane[] = [];
  try {
    const count = gpu ? 2 : Math.min(sparse ? 3 : 6, Math.max(1, Math.floor((navigator.hardwareConcurrency || 4) / 3)));
    for (let i = 0; i < count; i++) {
      const worker = createVideoWorker('inference');
      // The script can fail before the first frame finishes decoding.
      // Keep that failure across requests so a dead worker cannot stall a review.
      const lane: Lane = { worker, failed: false };
      workers.push(lane);
      const fail = (event: Event) => {
        event.preventDefault();
        lane.failed = true;
        lane.receive?.();
        lane.receive = undefined;
      };
      worker.onerror = fail;
      worker.onmessageerror = fail;
      worker.onmessage = ({ data }) => {
        lane.receive?.(data);
        lane.receive = undefined;
      };
      worker.postMessage({
        type: 'init-bbox',
        baseUrl: base,
        model: camera.bytes,
        backend: gpu ? 'webgpu' : 'wasm',
      } satisfies DetectorInput);
    }
    const total = Math.ceil(times.length / stride);
    const sample = samples(source, stride);
    let nextPicture = 0,
      hasGrid = false;
    for (let pass = 0; pass < 2; pass++) {
      const pending: { detection: Promise<Float32Array | undefined>; picture?: ImageData }[] = [];
      let index = 0;
      async function consume() {
        const { detection, picture } = pending.shift()!;
        const values = await detection;
        if (!values?.length) throw new DetectorFailure('Cube detector failed');
        survey.receive(index, values);
        index++;
        const preview = !sparse ? sample(survey, index - 1) : undefined;
        if (preview) hasGrid = true;
        progress({
          phase: 'tracking',
          fraction: 0.03 + 0.17 * (pass + index / total),
          frames: Math.min(index * stride, times.length),
          preview,
          trackingFrame: hasGrid ? undefined : picture,
        });
      }
      async function queue(pixels?: PixelFrame) {
        const i = index + pending.length;
        const { values, shape } = survey.tensor(i, pixels?.data);
        const lane = workers[i % count];
        if (lane.failed) throw new DetectorFailure('Cube detector unavailable');
        const detection = new Promise<Float32Array | undefined>((resolve) => {
          lane.receive = resolve;
          lane.worker.postMessage({ type: 'bbox', values, shape } satisfies DetectorInput, [values.buffer]);
        });
        // Keep a small picture with its own prediction, even if workers finish out of order.
        let picture: ImageData | undefined;
        if (pixels && !hasGrid && performance.now() >= nextPicture) {
          nextPicture = performance.now() + 100;
          try {
            const { data, width, height } = previewPixels(pixels, 480, sparse?.previewCrop);
            picture = new ImageData(data, width, height);
          } catch {
            /* Preview availability must not affect detection. */
          }
        }
        pending.push({ detection, picture });
        if (pending.length >= count) await consume();
      }
      if (!pass || sparse) {
        for await (const frame of source.frames(undefined, [w, h], stride)) await queue(frame);
      } else for (let i = 0; i < total; i++) await queue();
      while (pending.length) await consume();
      if (index !== total) throw Error('Incomplete detector survey');
      if (!pass) survey.select();
    }
    return survey.finish();
  } finally {
    for (const { worker } of workers) worker.terminate();
    jpeg?.close();
  }
}

export const strideBytes = 320 * 320 * 3;
export function readFrame(pixels: Blocks, size = strideBytes) {
  const read = openBlocks(pixels);
  return (i: number) => {
    const bytes = new Uint8Array(size);
    if (read(bytes, 0, bytes.length, i * size) !== size) throw Error('Incomplete frame');
    return bytes;
  };
}
export function previewFrame(data: Uint8Array, sample: Omit<CubePreview, 'rgb'>): CubePreview {
  let rgb = '';
  for (let y = 0; y < 320; y += 2)
    for (let x = 0; x < 320; x += 2) {
      const i = (y * 320 + x) * 3;
      rgb += String.fromCharCode(data[i + 2], data[i + 1], data[i]);
    }
  return { ...sample, rgb: btoa(rgb) };
}

export async function observe(
  camera: Camera,
  source: Recording,
  boxes: [number, number, number][],
  progress: Progress,
  opencv = false,
) {
  const observations = new Observations(camera.images, opencv);
  const sample = samples(source);
  const images = recorder(16 * strideBytes),
    flows = recorder(4 * 1024 ** 2);
  flows.append(new Uint8Array(new Int32Array([0, boxes.length - 1, 40, 4]).buffer));
  const queue = motionQueue(camera, (data) => flows.append(data));
  const crop = (i: number) => {
    const [x, y, d] = boxes[i];
    return { x, y, width: d, height: d };
  };
  let i = 0;
  try {
    for await (const frame of source.frames(crop)) {
      const detail = observations.append(frame.data, frame.width);
      images.append(detail);
      await queue.append(observations.gray());
      progress({
        phase: 'tracking',
        fraction: 0.38 + (0.16 * ++i) / boxes.length,
        frames: i,
        preview: sample(observations, i - 1),
      });
    }
    const pixels = images.finish();
    if (pixels.size !== boxes.length * strideBytes) throw Error('Incomplete observation');
    await queue.finish();
    const motion = flows.finish();
    const change = JSON.stringify({ change: observations.change });
    return { pixels, motion, change };
  } finally {
    queue.close();
  }
}
