/** Optional camera passes. Keep each decoded view in immutable pages and
 * let the original Python filters read only one batch into WASM at a time. */
import { gridFrame } from '../../../lib/video-recon/multi/grid-observation.ts';
import { openBlocks, recorder } from '../../../lib/video-recon/multi/native/blocks.ts';
import { assert, fs, path, read, write } from './sparse-host.mjs';

const pageSize = 4 * 1024 ** 2;
const scripts = '/client/scripts/video-recon-data/four/';

async function load(video, python) {
  if (video.api) return video.api;
  const [sources, model] = await Promise.all(['sparse-sources.json', 'sparse-stickers.onnx'].map(async name => {
    const response = await fetch(new URL(name, import.meta.url));
    if (!response.ok) throw Error('Missing four-layer refinement asset');
    return response;
  }));
  for (const [file, contents] of Object.entries(await sources.json()))
    python.FS.writeFile(scripts + file, contents);
  python.FS.writeFile(scripts + 'stickers.onnx', new Uint8Array(await model.arrayBuffer()));
  return video.api = python.pyimport('sparse_recapture');
}

function reader(blocks) {
  const copy = openBlocks(blocks);
  return (offset, length) => {
    const data = new Uint8Array(Math.min(length, Math.max(0, blocks.size - offset)));
    assert.equal(copy(data, 0, data.length, offset), data.length);
    return data;
  };
}

function append(parts) {
  return proxy => {
    const bytes = proxy.getBuffer('u8');
    try { parts.append(bytes.data); }
    finally { bytes.release(); }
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

export async function expandedView(video, _python, dest) {
  const frames = [];
  const { size, boxes } = read(path.join(dest, 'boxes.json'));
  video.crops.set(path.join(dest, 'follow.bin'), boxes);
  for await (const pixels of video.source.frames(crops(boxes), size)) addFrame(frames, pixels);
  assert.equal(frames.length, boxes.length);
  return video.pack('follow', frames, dest);
}

export async function steadyView(video, python, root, work) {
  const api = await load(video, python);
  const selection = fs.readFileSync(path.join(root, 'selection.json'));
  const flow = api.Steady(selection, fs.readFileSync(path.join(root, 'boxes.json')));
  let tracked;
  try {
    let wanted = flow.next();
    if (wanted >= 0) {
      for await (const pixels of video.source.frames(undefined, undefined, i => i === wanted)) {
        wanted = flow.next(pixels.data);
        if (wanted < 0) break;
      }
    }
    assert(wanted < 0);
    tracked = JSON.parse(flow.finish());
  } finally {
    flow.destroy();
  }
  if (tracked.skipped) return tracked;
  const { clip, report } = tracked;
  video.crops.set(path.join(work, 'follow.bin'), clip.boxes);
  const ink = recorder(pageSize);
  video.steady = [];
  const raw = await footage(video, clip.boxes, video.steady);
  const pixels = api.colours(raw, clip.frameCount, append(ink));
  fs.writeFileSync(path.join(work, 'selection.json'), selection);
  write(path.join(work, 'boxes.json'), { ...clip, sha256: pixels });
  fs.writeFileSync(path.join(work, 'network.ink'), ink.finish());
  return { ...report, pixels };
}

export async function observations(work, clip, refiner, video) {
  const ink = fs.readFileSync(path.join(work, 'network.ink'));
  const network = new Uint8Array(await new Blob(ink.pages).arrayBuffer());
  const { steady } = video;
  delete video.steady;
  assert.equal(steady.length, clip.frameCount);
  return video.pack('follow', steady, work, refiner(network, clip.size, clip.frameCount));
}
