/** Optional camera passes read immutable pixel pages in batches of 16. */
import Hash from 'next/dist/compiled/hash.js/sha256/256.js';
import { createVideoWorker, VIDEO_RECON_ASSETS } from '../../../lib/video-recon/engine/worker-assets.ts';
import { stabilize } from '../../../lib/video-recon/multi/native/steady.ts';
import { round } from '../../../lib/video-recon/multi/native/vision.ts';
import { gridFrame } from '../../../lib/video-recon/multi/grid-observation.ts';
import { openBlocks, recorder } from '../../../lib/video-recon/multi/native/blocks.ts';
import { assert, fs, path, read, write } from './sparse-host.mjs';

const pageSize = 4 * 1024 ** 2;
function reader(blocks) {
  const copy = openBlocks(blocks);
  return (offset, length) => {
    const data = new Uint8Array(Math.min(length, Math.max(0, blocks.size - offset)));
    assert.equal(copy(data, 0, data.length, offset), data.length);
    return data;
  };
}

const crops = boxes => i => {
  const [x, y, width] = boxes[i];
  return { x, y, width, height: width };
};

async function footage(video, boxes, frames) {
  const stream = recorder(pageSize);
  for await (const frame of video.source.frames(crops(boxes), 256)) {
    stream.append(frame.data);
    addFrame(frames, frame);
  }
  return reader(stream.finish());
}

function addFrame(frames, pixels) {
  const image = gridFrame(pixels, 384, undefined, 4);
  image.time = frames.length / 25;
  frames.push(image);
}

export async function expandedView(video, _camera, dest) {
  const frames = [];
  const { size, boxes } = read(path.join(dest, 'boxes.json'));
  video.crops.set(path.join(dest, 'follow.bin'), boxes);
  for await (const pixels of video.source.frames(crops(boxes), size)) addFrame(frames, pixels);
  assert.equal(frames.length, boxes.length);
  return video.pack('follow', frames, dest);
}

export async function steadyView(video, camera, root, work) {
  const selection = fs.readFileSync(path.join(root, 'selection.json'));
  const tracked = await stabilize(camera, video.source, read(path.join(root, 'boxes.json')));
  if (tracked.skipped) return tracked;
  const { clip, report } = tracked;
  video.crops.set(path.join(work, 'follow.bin'), clip.boxes);
  const ink = recorder(pageSize);
  video.steady = [];
  const raw = await footage(video, clip.boxes, video.steady);
  const pixels = await colours(camera.images, raw, clip.frameCount, ink);
  fs.writeFileSync(path.join(work, 'selection.json'), selection);
  write(path.join(work, 'boxes.json'), { ...clip, sha256: pixels });
  fs.writeFileSync(path.join(work, 'network.ink'), ink.finish());
  return { ...report, pixels, model: modelHash };
}

export async function observations(work, clip, refiner, video) {
  const ink = fs.readFileSync(path.join(work, 'network.ink'));
  const network = new Uint8Array(await new Blob(ink.pages).arrayBuffer());
  const { steady } = video;
  delete video.steady;
  assert.equal(steady.length, clip.frameCount);
  return video.pack('follow', steady, work, refiner(network, clip.size, clip.frameCount));
}

const modelHash = '48e9614eea914e4f3e0f94dd8bec289ad81a6a0bc5ebc4fdc8acf7e297ff2de0';
async function colours(images, read, count, ink) {
  const response = await fetch(new URL('sparse-stickers.onnx', import.meta.url));
  if (!response.ok) throw Error('Missing sticker network');
  const model = new Uint8Array(await response.arrayBuffer());
  assert.equal(new Hash().update(model).digest('hex'), modelHash);
  const digest = new Hash(), stride = 256 * 256 * 4, plane = 112 * 112;
  const worker = createVideoWorker('inference');
  try {
    const baseUrl = new URL(VIDEO_RECON_ASSETS, self.location.href).href;
    worker.postMessage({ type: 'init-bbox', backend: 'wasm', baseUrl, model }, [model.buffer]);
    for (let i = 0; i < count; i += 16) {
      const n = Math.min(16, count - i), raw = read(i * stride, n * stride);
      digest.update(raw);
      const values = new Float32Array(n * plane * 3);
      for (let j = 0; j < n; j++) {
        const bgr = images.convert(raw.subarray(j * stride, (j + 1) * stride), 256, images.cv.COLOR_RGBA2BGR);
        const small = images.resize(bgr, 256, 256, 112, 112);
        for (let k = 0; k < plane; k++) for (let c = 0; c < 3; c++) {
          values[(3 * j + c) * plane + k] = Math.fround(small[k * 3 + 2 - c] / 127.5) - 1;
        }
      }
      const logits = await new Promise((resolve, reject) => {
        worker.onmessage = e => resolve(e.data);
        worker.onerror = worker.onmessageerror = () => reject(Error('Sticker inference unavailable'));
        worker.postMessage({ type: 'stickers', values, shape: [n,3,112,112] }, [values.buffer]);
      });
      assert.equal(logits.length, n * plane * 10);
      const packed = new Uint8Array(n * plane).fill(15);
      for (let j = 0; j < n; j++) for (let k = 0; k < plane; k++) {
        const index = j * 10 * plane + k;
        let best = -Infinity, label = 0, sum = 0;
        for (let c = 0; c < 9; c++) {
          const score = logits[index + c * plane];
          if (score > best) { best = score; label = c; }
        }
        if (label >= 6) continue;
        for (let c = 0; c < 9; c++) sum += Math.exp(logits[index + c * plane] - best);
        const confidence = Math.fround(1 / sum);
        if (confidence >= .55) packed[j * plane + k] = (round(Math.fround(confidence * 255)) & 240) | label;
      }
      ink.append(packed);
    }
    return digest.digest('hex');
  } finally { worker.terminate(); }
}
