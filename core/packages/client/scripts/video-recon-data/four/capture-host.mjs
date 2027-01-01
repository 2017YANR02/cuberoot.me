/** Native file and process adapter for the optional camera passes. */
import { createHash } from 'node:crypto';
import { assert, fs, path, run } from './reader-host.mjs';
import { detail, pack } from './observe.mjs';
import { gridFrame, locateGrid } from '../../../lib/video-recon/multi/grid-observation.ts';

const here = import.meta.dirname;

export async function context({ video, python, view, selection, shared, boxes, file, filtered }) {
  const args = view === 'conservative'
    ? [path.join(here, 'filter_context.py'), video, selection, shared, file]
    : [path.join(here, 'focus_context.py'), view, video, selection, boxes, shared, filtered, file];
  const { stdout } = await run(python, ['-B', ...args]);
  return JSON.parse(stdout);
}

export async function expandedView(video, python, dest) {
  await run(python, ['-B', path.join(here, 'follow.py'), video, dest, 'recrop']);
  return detail(dest, 1);
}

export async function refine(video, python = process.env.PYTHON || 'python3', root, dir, conservative, anchor) {
  const { stdout } = await run(python, ['-B', path.join(here, 'refine_opening.py'), video,
    path.join(root, 'selection.json'), path.join(dir, 'shape.txt'), conservative, anchor]);
  return JSON.parse(stdout);
}

export async function steadyView(video, python, root, work) {
  const { stdout } = await run(python, ['-B', path.join(here, 'steady.py'), video,
    path.join(root, 'selection.json'), path.join(root, 'boxes.json'), work]);
  return JSON.parse(stdout);
}

export function observations(work, clip, refiner) {
  const { frameCount: count, size, a, fps } = clip;
  const pixels = createHash('sha256');
  const raw = new Uint8ClampedArray(size * size * 4);
  const frames = [];
  const fd = fs.openSync(path.join(work, 'crop.rgba'), 'r');
  try {
    assert.equal(fs.fstatSync(fd).size, count * raw.length);
    for (let i = 0; i < count; i++) {
      assert.equal(fs.readSync(fd, raw, 0, raw.length, null), raw.length);
      pixels.update(raw);
      frames.push(
        gridFrame({ time: (a + i) / fps, width: size, height: size, data: raw }, 384, undefined, 4),
      );
    }
  } finally {
    fs.closeSync(fd);
  }
  assert.equal(pixels.digest('hex'), clip.sha256);
  const network = fs.readFileSync(path.join(work, 'network.ink'));
  return pack(frames, clip.sha256, work, 'follow', locateGrid(frames), undefined, refiner(network, size, count));
}
