import type { InferenceSession } from 'onnxruntime-web';
import {
  createFrameDetector, defaultPoseModel, type FrameDetection, type ModelVariant, type PhotoPixels,
} from '@cuberoot/shared/cube-photo/model';
import manifest from '../../public/vendor/video-recon/models/detector.json';
import { loadModelBytes } from '../video-recon/engine/model-cache';
import { VIDEO_RECON_ASSETS } from '../video-recon/engine/worker-assets';

type Progress = (receivedBytes: number, totalBytes: number) => void;
type ModelDetection = Omit<FrameDetection, 'landmarks'>;

/** The browser worker and offline evaluation share the exact same single-frame detector. */
export async function createPhotoDetector(
  ort: typeof import('onnxruntime-web/wasm'),
  readModel: (model: ModelVariant, report: (received: number) => void) => Promise<Uint8Array>,
  onProgress?: Progress,
) {
  const variant = defaultPoseModel(manifest);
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
    return session;
  }

  try {
    onProgress?.(0, total);
    const bbox = await load(manifest.bbox);
    const pose = await load(variant);
    onProgress = undefined; // Do not retain the first request's callback with the sessions.
    const { probe } = createFrameDetector(manifest, async (model, chw, dims) => {
      const session = model === manifest.bbox ? bbox : pose;
      const input = new ort.Tensor('float32', chw, dims);
      let outputs: InferenceSession.ReturnType | undefined;
      try {
        outputs = await session.run({ [model.inputName]: input });
        const output = outputs[model.outputName];
        if (!(output.data instanceof Float32Array)) throw new Error('Unexpected photo detector output type');
        // Decode after cleanup. Copy only the small output, never the model or the input.
        return { data: output.data.slice(), dims: [...output.dims] };
      } finally {
        input.dispose();
        if (outputs) for (const tensor of Object.values(outputs)) tensor.dispose();
      }
    });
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
