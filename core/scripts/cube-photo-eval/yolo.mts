/** Offline adapter for the browser worker's single-frame detector. */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { resolveWorkspacePath } from '../resolve-workspace-path.mjs';
import { createPhotoDetector } from '../../packages/client/lib/cube-photo/model-detector.ts';

export async function createYolo() {
  const client = resolve(import.meta.dirname, '../..', resolveWorkspacePath('@cuberoot/client'));
  const models = join(client, 'public/vendor/video-recon/models');
  const ort = createRequire(join(client, 'package.json'))('onnxruntime-web');
  ort.env.wasm.numThreads = 1;
  const detector = await createPhotoDetector(ort, async model => {
    const bytes = await readFile(join(models, model.file));
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    if (bytes.length !== model.bytes || !model.file.endsWith(`.${hash}.onnx`)) {
      throw new Error(`Video model integrity check failed for ${model.file}`);
    }
    return bytes;
  });
  return {
    async probe(image: Parameters<typeof detector.probe>[0]) {
      const start = performance.now();
      const result = await detector.probe(image);
      return { ...result, elapsedMs: performance.now() - start };
    },
    close: detector.close,
  };
}
