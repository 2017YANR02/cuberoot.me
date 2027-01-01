import { VIDEO_RECON_ASSETS } from '../../engine/worker-assets';

import { type Blocks, type PageMessage } from './blocks';
import { runReader } from './reader-runtime';

interface SideInput {
  files: Map<string, Uint8Array>;
  pixels: Blocks;
  motion: Blocks;
  calibrated: boolean;
  saveTip: boolean;
  command: string[];
}

const post = self as unknown as { postMessage(data: unknown, transfer?: Transferable[]): void };
const pending: PageMessage[] = [];
self.onmessage = async ({ data }: MessageEvent<SideInput | PageMessage>) => {
  if ('page' in data) { pending.push(data); return; }
  self.onmessage = null;
  for (const { file, index, page } of pending) data[file].pages[index] = page;
  pending.length = 0;
  const { pixels, motion, files, calibrated, command } = data;
  try {
    const response = await fetch(VIDEO_RECON_ASSETS + 'nxn/reader.wasm');
    if (!response.ok) throw Error('Missing NxN reader');
    const inputs = new Map<string, Uint8Array | Blocks>();
    for (const [file, bytes] of files) inputs.set('/job/' + file, bytes);
    inputs.set('/frames/pixels.bgr', pixels);
    inputs.set('/frames/motion.bin', motion);
    const prefix = command[2];
    const reader = await runReader({
      name: calibrated ? 'nxn-camera' : 'nxn-reader', binary: new Uint8Array(await response.arrayBuffer()),
      args: command, inputs, preview: line => post.postMessage({ preview: JSON.parse(line) }),
    });
    if (reader.code) throw Error('Reader exited ' + reader.code + ' ' + reader.stderr);
    const outputs = new Map<string, Uint8Array>();
    const suffixes = command[3] === 'photometry' ? ['.votes'] : ['.path', '.anchors', '.frontier', '.tip'];
    for (const suffix of suffixes) {
      if (suffix === '.tip' && !data.saveTip) continue;
      const file = prefix + suffix;
      outputs.set(file.slice('/job/'.length), reader.read(file));
    }
    post.postMessage({ outputs }, [...outputs.values()].map(x => x.buffer as ArrayBuffer));
  } catch {
    post.postMessage({ failed: true });
  }
};
