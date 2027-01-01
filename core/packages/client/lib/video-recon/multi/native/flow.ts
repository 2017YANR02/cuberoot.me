import { createVideoWorker } from '../../engine/worker-assets';
import type { Camera } from './camera';

// Keep prepared motion images bounded regardless of clip length. Use the
// same Python implementation in the main review if a helper cannot start.
export function motionQueue(camera: Camera, write: (data: Uint8Array) => void) {
  const lanes = Math.min(3, Math.floor((navigator.hardwareConcurrency || 2) / 4));
  const workers: Worker[] = [];
  const pending: Array<() => Promise<void>> = [];
  const stride = 160 * 160;
  const batch = new Uint8Array(25 * stride);
  let used = 0, next = 0;
  let fallback: Awaited<ReturnType<Camera['motion']>> | undefined;
  const local = async (bytes: Uint8Array) => {
    fallback ??= await camera.motion();
    const result = fallback.batch(bytes);
    const buffer = result.getBuffer('u8');
    try { write(buffer.data); }
    finally { buffer.release(); result.destroy(); }
  };

  async function dispatch() {
    if (used < 2) return;
    const bytes = batch.slice(0, used * stride);
    batch.copyWithin(0, (used - 1) * stride, used * stride);
    used = 1;
    if (!lanes) return local(bytes);
    const slot = next++ % lanes;
    const result = new Promise<Uint8Array | undefined>(resolve => {
      try {
        const worker = workers[slot] ??= createVideoWorker('nxn-flow');
        worker.onerror = worker.onmessageerror = () => resolve(undefined);
        worker.onmessage = e => resolve(e.data);
        worker.postMessage(bytes);
      } catch { resolve(undefined); }
    });
    pending.push(async () => {
      const fields = await result;
      if (fields?.length === (bytes.length / stride - 1) * 40 * 40 * 12) write(fields);
      else await local(bytes);
    });
    if (pending.length >= lanes) await pending.shift()!();
  }
  return {
    async append(gray: Uint8Array) {
      batch.set(gray, used++ * stride);
      if (used * stride === batch.length) await dispatch();
    },
    async finish() {
      await dispatch();
      for (const consume of pending) await consume();
    },
    close() {
      for (const worker of workers) worker.terminate();
      fallback?.destroy();
    },
  };
}
