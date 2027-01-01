import { trackingPacket } from './tracking-preview';
import { previewPixels } from '../cube-preview';
import { cubeGeometry } from '../cube-geometry';
import { openBlocks, recorder, type Blocks } from './blocks';
import { motionQueue } from './flow';
import { createJpeg } from './jpeg';
import { linearBgr } from './resize';
import { hasWebGpuAdapter } from '../../engine/runtime-config';
import { loadModelBytes } from '../../engine/model-cache';
import type { PixelCrop } from '../../engine/source-crop';
import type { DetectorInput } from '../../engine/detector';
import { createVideoWorker, VIDEO_RECON_ASSETS } from '../../engine/worker-assets';
import type { CubePreview, MultiProgress, PixelFrame } from '../types';
import type { Recording } from './source';

export const base = new URL(VIDEO_RECON_ASSETS, self.location.href).href;
export const nxn = base + 'nxn/';
type Disposable = { destroy(): void };
type ArrayView<T> = Disposable & { getBuffer(kind: 'u8' | 'f32'): { data: T; shape: number[]; release(): void } };
type Survey = Disposable & {
  preview?(index: number, time: number): ArrayView<Uint8Array> | undefined;
  settings(): string;
  tensor(index: number, pixels?: Uint8ClampedArray): ArrayView<Float32Array>;
  receive(index: number, values: Float32Array): void;
  select(): void;
  finish(): string;
};
export type GapReview = Disposable & {
  inspect(name: string): boolean;
  offer(): boolean;
  needs_confirmation(): boolean;
};
export type Plan = { name: string; gap?: 'inspect' | 'confirm' | null; prior: string | null; calibrated: boolean; stabilize: boolean; commands: string[][] };
type Observations = Disposable & {
  append(pixels: Uint8ClampedArray, width: number): ArrayView<Uint8Array>;
  preview(index: number, time: number): ArrayView<Uint8Array> | undefined;
  gray(pixels?: Uint8Array): ArrayView<Uint8Array>;
  motion(): string;
};
type Flow = Disposable & { batch(gray: Uint8Array): ArrayView<Uint8Array> };
interface Python {
  FS: { readFile(path: string): Uint8Array; mkdirTree(path: string): void; writeFile(path: string, contents: string | Uint8Array): void };
  loadPackage(name: string): Promise<void>;
  runPython(code: string): unknown;
  pyimport(name: 'browser'): {
    Survey(width: number, height: number, fps: number, times: string,
      jpeg?: Awaited<ReturnType<typeof createJpeg>>, linear?: typeof linearBgr): Survey;
    Observations(linear?: typeof linearBgr): Observations;
    ink(frames: number, read: (index: number) => Uint8Array): ArrayView<Uint8Array>;
    pickup_candidate(change: string, fps: number): boolean;
    pickup_region(track: string): string;
    pickup_view(track: string, shape: string, read: (index: number) => Uint8Array): string;
    pickup_series(track: string, read: (index: number) => Uint8Array): string;
    pickup_plan(track: string, series: string, seeds: string): string;
    pickup_expand(track: string, series: string, path: string, reverse: boolean): string;
    background(boxes: string, read: (index: number) => Uint8Array): ArrayView<Uint8Array>;
    plan(fps: number, first: number, last: number, order: number): string;
  };
  pyimport(name: 'gap_fusion'): { GapReview(root: string): GapReview };
  pyimport(name: 'motion'): { Motion(operators: unknown): Flow };
  pyimport(name: 'sparse_adapter'): { Survey(selection: string, linear: typeof linearBgr): Survey };
}
export type Progress = (progress: MultiProgress) => void;
async function read(path: string) {
  const response = await fetch(path);
  if (!response.ok) throw Error('Missing video reader asset');
  return response.json();
}
export async function cameraRuntime(dependency: 'numpy' | 'opencv-python' = 'opencv-python') {
  const { loadPyodide } = await import(nxn + 'pyodide.mjs');
  const [py, scripts]: [Python, Record<string, string>] = await Promise.all([
    loadPyodide({ indexURL: nxn }), read(nxn + 'sources.json'),
  ]);
  const root = '/client/scripts/video-recon-data/';
  for (const folder of ['four', 'nxn/pickup']) py.FS.mkdirTree(root + folder);
  for (const [file, contents] of Object.entries(scripts)) py.FS.writeFile(root + file, contents);
  await py.loadPackage(dependency);
  py.runPython("import sys; sys.path.insert(0, '/client/scripts/video-recon-data/nxn')");
  return py;
}

// The flow worker and in-process fallback must use the same OpenCV build.
export async function loadFlow(py: Python) {
  const create = (await import(nxn + 'dis.mjs')).default;
  return py.pyimport('motion').Motion(await create());
}

export async function loadCamera() {
  const [py, manifest]: [Python, { bbox: { file: string; bytes: number } }] =
    await Promise.all([cameraRuntime(), read(base + 'models/detector.json')]);
  const { bytes } = await loadModelBytes(base, manifest.bbox, () => {});
  const models = '/client/public/vendor/video-recon/models/';
  py.FS.mkdirTree(models);
  py.FS.writeFile(models + 'detector.json', JSON.stringify(manifest));
  py.FS.writeFile(models + manifest.bbox.file, bytes);
  return { py, api: py.pyimport('browser'), bytes, motion: () => loadFlow(py) };
}
export type Camera = Awaited<ReturnType<typeof loadCamera>>;

export function copy<T extends Float32Array | Uint8Array>(source: ArrayView<T>, kind: 'u8' | 'f32') {
  const buffer = source.getBuffer(kind);
  try { return { values: buffer.data.slice() as T & { buffer: ArrayBuffer }, shape: buffer.shape }; }
  finally { buffer.release(); source.destroy(); }
}

function samples(source: Recording, stride = 1) {
  let due = 0;
  const puzzle = cubeGeometry(source.order);
  return (reader: Pick<Survey, 'preview'>, index: number) => {
    if (!reader.preview || performance.now() < due) return;
    due = performance.now() + 200;
    try {
      const data = reader.preview(index, source.times[index * stride]);
      if (data) return trackingPacket(copy(data, 'u8').values, puzzle, source.first);
    } catch { /* A missing preview does not invalidate the observation. */ }
  };
}

type SurveyOptions = 'opencv' | { selection: unknown; previewCrop?: PixelCrop };

// A bounded, ordered pool. Never transfer a view of the Python heap, nor
// keep full-resolution frames pending while a slower prediction finishes.
export async function locate(camera: Camera, source: Recording, progress: Progress,
  options?: SurveyOptions) {
  if (await hasWebGpuAdapter(navigator.gpu)) {
    try { return await surveyCube(camera, source, progress, true, options); }
    catch (error) { if (!(error instanceof DetectorFailure)) throw error; }
  }
  return surveyCube(camera, source, progress, false, options);
}

class DetectorFailure extends Error {}
async function surveyCube(camera: Camera, source: Recording, progress: Progress, gpu: boolean,
  options?: SurveyOptions) {
  const { times, fps, width, height } = source;
  const sparse = options === 'opencv' ? undefined : options;
  const jpeg = options ? undefined : await createJpeg();
  const survey = sparse ? camera.py.pyimport('sparse_adapter').Survey(JSON.stringify(sparse.selection), linearBgr)
    : jpeg ? camera.api.Survey(width, height, fps, JSON.stringify(times), jpeg, linearBgr)
    : camera.api.Survey(width, height, fps, JSON.stringify(times));
  const [stride, w, h] = sparse ? [1, width, height] : JSON.parse(survey.settings());
  const workers: Worker[] = [];
  try {
    const count = gpu ? 2 : Math.min(sparse ? 3 : 6, Math.max(1, Math.floor((navigator.hardwareConcurrency || 4) / 3)));
    for (let i = 0; i < count; i++) {
      const worker = createVideoWorker('inference');
      workers.push(worker);
      worker.postMessage({ type: 'init-bbox', baseUrl: base, model: camera.bytes,
        backend: gpu ? 'webgpu' : 'wasm' } satisfies DetectorInput);
    }
    const total = Math.ceil(times.length / stride);
    const sample = samples(source, stride);
    let nextPicture = 0, hasGrid = false;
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
        progress({ phase: 'tracking', fraction: .03 + .17 * (pass + index / total), frames: Math.min(index * stride, times.length),
          preview, trackingFrame: hasGrid ? undefined : picture });
      }
      async function queue(pixels?: PixelFrame) {
        const i = index + pending.length;
        const { values, shape } = copy(survey.tensor(i, pixels?.data), 'f32');
        const worker = workers[i % count];
        const detection = new Promise<Float32Array | undefined>(resolve => {
          worker.onmessage = ({ data }) => resolve(data);
          worker.onerror = worker.onmessageerror = () => resolve(undefined);
          worker.postMessage({ type: 'bbox', values, shape } satisfies DetectorInput, [values.buffer]);
        });
        // Keep a small picture with its own prediction, even if workers finish out of order.
        let picture: ImageData | undefined;
        if (pixels && !hasGrid && performance.now() >= nextPicture) {
          nextPicture = performance.now() + 100;
          try {
            const { data, width, height } = previewPixels(pixels, 480, sparse?.previewCrop);
            picture = new ImageData(data, width, height);
          } catch { /* Preview availability must not affect detection. */ }
        }
        pending.push({ detection, picture });
        if (pending.length >= count) await consume();
      }
      if (!pass || sparse) {
        for await (const frame of source.frames(undefined, [w, h], stride)) await queue(frame);
      } else for (let i = 0; i < total; i++) await queue();
      while (pending.length) await consume();
      if (index !== total) throw Error('Incomplete detector survey');
      if (sparse || pass === 0) survey.select();
    }
    return JSON.parse(survey.finish()) as { boxes: [number, number, number][]; stableBoxes?: [number, number, number][]; medianWidth: number };
  } finally {
    for (const worker of workers) worker.terminate();
    survey.destroy();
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
export function previewFrame(data: Uint8Array, sample: Omit<CubePreview,'rgb'>): CubePreview {
  let rgb = '';
  for (let y = 0; y < 320; y += 2) for (let x = 0; x < 320; x += 2) {
    const i = (y * 320 + x) * 3;
    rgb += String.fromCharCode(data[i + 2], data[i + 1], data[i]);
  }
  return { ...sample, rgb: btoa(rgb) };
}

export async function observe(camera: Camera, source: Recording,
  boxes: [number,number,number][], progress: Progress, opencv = false) {
  const observations = opencv ? camera.api.Observations() : camera.api.Observations(linearBgr);
  const sample = samples(source);
  const images = recorder(16 * strideBytes), flows = recorder(4 * 1024 ** 2);
  flows.append(new Uint8Array(new Int32Array([0, boxes.length - 1, 40, 4]).buffer));
  const queue = motionQueue(camera, data => flows.append(data));
  const crop = (i: number) => {
    const [x,y,d] = boxes[i];
    return { x, y, width: d, height: d };
  };
  let i = 0;
  try {
    for await (const frame of source.frames(crop)) {
      const detail = copy(observations.append(frame.data, frame.width), 'u8').values;
      images.append(detail);
      await queue.append(copy(observations.gray(), 'u8').values);
      progress({ phase: 'tracking', fraction: .38 + .16 * ++i / boxes.length, frames: i, preview: sample(observations, i - 1) });
    }
    const pixels = images.finish();
    if (pixels.size !== boxes.length * strideBytes) throw Error('Incomplete observation');
    await queue.finish();
    const motion = flows.finish();
    const change = observations.motion();
    return { pixels, motion, change };
  } finally { queue.close(); observations.destroy(); }
}
export function trials(camera: Camera, fps: number, first: number, last: number, order: number): Plan[] {
  return JSON.parse(camera.api.plan(fps, first, last, order));
}
