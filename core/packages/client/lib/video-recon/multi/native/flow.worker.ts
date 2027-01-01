import { cameraRuntime, copy, loadFlow } from './camera';

// Each batch starts with its predecessor's final grayscale image. DIS has
// no temporal state, so scheduling cannot change the computed fields.
const send = self as unknown as { postMessage(data: Uint8Array, transfer: Transferable[]): void };
const ready = cameraRuntime('numpy').then(loadFlow);
self.onmessage = async ({ data }: MessageEvent<Uint8Array>) => {
  try {
    const motion = await ready;
    const { values } = copy(motion.batch(data), 'u8');
    send.postMessage(values, [values.buffer]);
  } catch {
    send.postMessage(new Uint8Array(), []);
  }
};
