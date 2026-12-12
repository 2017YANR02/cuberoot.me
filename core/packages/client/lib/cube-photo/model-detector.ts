import type { InferenceSession } from 'onnxruntime-web';
import type { PhotoPixels } from './detect';
import manifest from '../../public/vendor/video-recon/models/detector.json';
import {
  decode, decodeCube, letterbox, rgbaToChw, RoiTracker, roiTransform,
  type Box, type ModelVariant, type Transform,
} from '../video-recon/engine/detector';
import { paddedPixels, posePixels, resizeLinear } from '../video-recon/engine/preprocess';
import { loadModelBytes } from '../video-recon/engine/model-cache';
import { VIDEO_RECON_ASSETS } from '../video-recon/engine/worker-assets';

type Progress = (receivedBytes: number, totalBytes: number) => void;
interface ModelDetection {
  box: Box | null;
  stickers: { x: number; y: number; color: string; score: number }[];
}
const settings = {
  thresholds: manifest.classThresholds, presenceThreshold: manifest.presenceThreshold,
  bboxThreshold: manifest.bbox.threshold, roiPadding: manifest.tracking.roiPadding,
};

function crop(image: PhotoPixels, t: Transform) {
  const pixels = new Uint8ClampedArray(t.cropWidth * t.cropHeight * 4);
  for (let row = 0; row < t.cropHeight; row++) {
    const offset = ((row + t.cropY) * image.width + t.cropX) * 4;
    pixels.set(image.data.subarray(offset, offset + t.cropWidth * 4), row * t.cropWidth * 4);
  }
  return pixels;
}

/** The browser worker and offline evaluation share the exact same single-frame detector. */
export async function createPhotoDetector(
  ort: typeof import('onnxruntime-web/wasm'),
  readModel: (model: ModelVariant, report: (received: number) => void) => Promise<Uint8Array>,
  onProgress?: Progress,
) {
  const variant = manifest.variants.find(v => v.size === manifest.defaultSize);
  if (!variant) throw new Error('Missing default video pose model');
  const total = manifest.bbox.bytes + variant.bytes;
  let loaded = 0;
  const sessions: InferenceSession[] = [];
  async function close() {
    await Promise.allSettled(sessions.splice(0).map(session => session.release()));
  }

  async function load(model: ModelVariant) {
    const bytes = await readModel(model, received => onProgress?.(loaded + received, total));
    loaded += bytes.byteLength;
    onProgress?.(loaded, total); // Cache hits skip streaming progress.
    const session = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'], graphOptimizationLevel: 'all',
    });
    sessions.push(session);
    // The browser's verified download has been copied into WASM memory.
    if (bytes.constructor === Uint8Array && bytes.buffer instanceof ArrayBuffer && bytes.byteLength === bytes.buffer.byteLength) {
      bytes.buffer.transfer?.(0);
    }
    return async function run<T>(pixels: Uint8ClampedArray, t: Transform,
      read: (data: Float32Array, dims: readonly number[]) => T): Promise<T> {
      const input = new ort.Tensor('float32', rgbaToChw(pixels), [1, 3, t.inputHeight, t.inputWidth]);
      let outputs: InferenceSession.ReturnType | undefined;
      try {
        outputs = await session.run({ [model.inputName]: input });
        const output = outputs[model.outputName];
        if (!(output.data instanceof Float32Array)) throw new Error('Unexpected photo detector output type');
        return read(output.data, output.dims);
      } finally {
        input.dispose();
        if (outputs) for (const tensor of Object.values(outputs)) tensor.dispose();
      }
    };
  }

  try {
    onProgress?.(0, total);
    const bbox = await load(manifest.bbox);
    const pose = await load(variant);
    onProgress = undefined; // Do not retain the first request's callback with the sessions.
    const probe = async (image: PhotoPixels): Promise<ModelDetection & { landmarks: number }> => {
      const { width, height, data } = image;
      if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1
        || data.length !== width * height * 4) throw new Error('Expected an RGBA image');
      const t = letterbox(width, height, manifest.bbox.size, false, manifest.bbox.rect ? manifest.bbox.stride : 0);
      const scaled = resizeLinear(data, width, height, t.resizedWidth, t.resizedHeight);
      const padded = paddedPixels(scaled, t.resizedWidth, t.resizedHeight, t.inputWidth, t.inputHeight, t.padX, t.padY);
      const cube = await bbox(padded, t, (values, dims) => decodeCube(values, dims, t, settings.bboxThreshold));
      if (!cube) return { box: null, stickers: [], landmarks: 0 };

      // Reacquire every photo. No tracking state or pixels carry over from the previous request.
      const roi = new RoiTracker().initialize(cube, width, height, settings.roiPadding);
      const region = roiTransform(width, height, variant.size, roi);
      const pixels = posePixels(crop(image, region), region.cropWidth, region.cropHeight, manifest.viewSize, variant.size);
      const points = await pose(pixels, region, (values, dims) => decode(values, dims, region, manifest, settings));
      const stickers = points.filter(p => p.classId >= 3).map(({ classId, x, y, score }) =>
        ({ x, y, color: manifest.classes[classId], score }));
      return { box: cube.box, stickers, landmarks: points.length - stickers.length };
    };
    return { probe, close };
  } catch (error) {
    await close();
    throw error;
  }
}

async function open(cacheOnly: boolean, onProgress?: Progress) {
  const ort = await import('onnxruntime-web/wasm');
  const base = new URL(VIDEO_RECON_ASSETS, self.location.origin).href;
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = {
    mjs: new URL('runtime/ort-wasm-simd-threaded.512m.mjs', base).href,
    wasm: new URL('runtime/ort-wasm-simd-threaded.wasm', base).href,
  };
  return createPhotoDetector(ort, async (model, report) => (await loadModelBytes(base, model, report, cacheOnly)).bytes, onProgress);
}

// PhotoWorkers allows one in-flight frame and terminates this worker on
// cancellation or initialization failure. Completed frames reuse both sessions.
let detector: Awaited<ReturnType<typeof open>> | undefined;
export async function detectPhotoModel(image: PhotoPixels, cacheOnly: boolean, onProgress?: Progress): Promise<ModelDetection> {
  detector ??= await open(cacheOnly, onProgress);
  const { box, stickers } = await detector.probe(image);
  return { box, stickers };
}
