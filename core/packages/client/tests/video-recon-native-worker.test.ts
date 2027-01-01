import { createHash } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { openBlocks, recorder, sendBlocks, type PageMessage } from '@/lib/video-recon/multi/native/blocks';
import { readers } from '@/lib/video-recon/multi/native/readers';
import { linearBgr } from '@/lib/video-recon/multi/native/resize';

vi.mock('@/lib/video-recon/multi/native/camera', () => ({ base: '/' }));
afterEach(() => { vi.unstubAllGlobals(); });

it('preserves the native detector input at odd crop boundaries', () => {
  // Reference generated with cv2.resize(..., interpolation=cv2.INTER_LINEAR) on ARM OpenCV 5.1.
  const src = Uint8Array.from({ length: 583 * 434 * 3 }, (_, i) => i * 91 + Math.floor(i / 5) * 37);
  const bgr = linearBgr(src, 583, 434, 640, 476);
  expect(createHash('sha256').update(bgr).digest('hex')).toBe(
    'c7e615d9276079d3df79089fd9d81bda1c0652804ed2f7a7e82a9cfdbf9a8e2d',
  );
});

it('keeps frames readable in both directions when a private Blob store fills up mid-recording', () => {
  // Chrome may return a Blob of the expected size but fail on its first read.
  let remaining = 1;
  class Page {
    readonly bytes: Uint8Array;
    readonly valid = remaining-- > 0;
    constructor([data]: Uint8Array[]) { this.bytes = data.slice(); }
    get size() { return this.bytes.length; }
    slice(start: number, end: number) {
      return { valid: this.valid, bytes: this.bytes.slice(start, end) };
    }
  }
  vi.stubGlobal('Blob', Page);
  vi.stubGlobal('FileReaderSync', class {
    readAsArrayBuffer(page: Page) {
      if (!page.valid) throw new DOMException('Store full', 'NotReadableError');
      return page.bytes.slice().buffer;
    }
  });
  const recording = recorder(4);
  recording.append(Uint8Array.of(1, 2, 3));
  recording.append(Uint8Array.of(4, 5, 6, 7, 8, 9, 10));
  const data = recording.finish();
  for (const reverse of [false, true]) {
    const parts: PageMessage[] = [];
    const worker = {
      postMessage(message: PageMessage, transfer: ArrayBuffer[]) {
        parts.push(structuredClone(message, { transfer }));
      },
    } as unknown as Worker;
    const received = sendBlocks(worker, 'pixels', data);
    for (const { index, page } of parts) received.pages[index] = page;
    const read = openBlocks(received);
    const bytes = new Uint8Array(12);
    for (const start of reverse ? [7, 2] : [2, 7]) {
      expect(read(bytes, start + 1, 5, start)).toBe(Math.min(5, 10 - start));
    }
    expect([...bytes]).toEqual([0, 0, 0, 3, 4, 5, 6, 7, 8, 9, 10, 0]);
  }
});

it('stops in-flight and prefetched searches as soon as the alternate capture verifies', async () => {
  const stopped: string[] = [];
  vi.stubGlobal('navigator', { hardwareConcurrency: 12 });
  vi.stubGlobal('Worker', class {
    id = '';
    postMessage({ command }: { command: string[] }) { this.id = command[0]; }
    terminate() { stopped.push(this.id); }
  });
  const empty = new Uint8Array();
  const files = new Map(['ink.bin', 'shape.txt', 'seeds.txt'].map(name => [name, empty]));
  const blocks = { size: 0, blockSize: 1024, pages: [] };
  const plans = ['timing', 'camera-compact'].map(name => ({
    name, calibrated: false, prior: null, stabilize: false, commands: [[name + '/forward'], [name + '/reverse']],
  }));
  let verify!: () => void;
  const known = new Promise<void>(resolve => { verify = resolve; });
  const jobs = readers(plans, files, { pixels: blocks, motion: blocks, ink: empty, background: () => empty },
    () => {}, known);
  const result = jobs.next();
  expect(stopped).toEqual([]);
  verify();
  expect((await result).done).toBe(true);
  expect(stopped.sort()).toEqual(['camera-compact/forward', 'camera-compact/reverse', 'timing/forward', 'timing/reverse']);
});
