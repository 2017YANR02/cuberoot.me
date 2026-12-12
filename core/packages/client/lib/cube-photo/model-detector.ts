import type { InferenceSession } from 'onnxruntime-web';
import {
  createFrameDetector, defaultPoseModel, type ModelVariant,
} from '@cuberoot/shared/cube-photo/model';
import manifest from '../../public/vendor/video-recon/models/detector.json';

/** WASM adapter used by offline Blender evaluation only. The photo page uses the server. */
export async function createPhotoDetector(
  ort: typeof import('onnxruntime-web/wasm'),
  readModel: (model: ModelVariant) => Promise<Uint8Array>,
) {
  const variant = defaultPoseModel(manifest);
  const sessions: InferenceSession[] = [];
  async function close() {
    await Promise.allSettled(sessions.splice(0).map(session => session.release()));
  }

  async function load(model: ModelVariant) {
    const bytes = await readModel(model);
    const session = await ort.InferenceSession.create(bytes, {
      executionProviders: ['wasm'], graphOptimizationLevel: 'all',
    });
    sessions.push(session);
    // The verified weights have been copied into WASM memory.
    if (bytes.constructor === Uint8Array && bytes.buffer instanceof ArrayBuffer && bytes.byteLength === bytes.buffer.byteLength) {
      bytes.buffer.transfer?.(0);
    }
    return session;
  }

  try {
    const bbox = await load(manifest.bbox);
    const pose = await load(variant);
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
