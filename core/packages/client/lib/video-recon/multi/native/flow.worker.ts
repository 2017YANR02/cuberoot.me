import { createFlow, loadVision, ImageOps } from './vision';

// Each batch starts with its predecessor's final grayscale image. DIS has
// no temporal state, so scheduling cannot change the computed fields.
const send = self as unknown as { postMessage(data: Uint8Array, transfer: Transferable[]): void };
const ready = loadVision().then(cv => createFlow(new ImageOps(cv)));
self.onmessage = async ({ data }: MessageEvent<Uint8Array>) => {
  try {
    const motion = await ready;
    const values = motion.batch(data);
    send.postMessage(values, [values.buffer]);
  } catch {
    send.postMessage(new Uint8Array(), []);
  }
};
