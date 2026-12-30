/** Re-detect the pickup and recover a magnified view when the overview is
 * too small. Only the search itself receives the initial facelet state. */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { gridFrame, locateGrid } from '../../../lib/video-recon/multi/grid-observation.ts';
import { openAnchor } from '../../../lib/video-recon/multi/grid-open-locate.ts';
import { openingModel } from '../../../lib/video-recon/multi/grid-open-votes.ts';
import { opening, pack, read } from './observe.mjs';
import { openPickup } from './open.mjs';
import { cube } from './turns.mjs';

function observations(work, clip) {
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
  const side = Math.sqrt(network.length / count);
  assert.equal(side, 112);
  const map = Array.from({ length: size }, (_, p) => Math.floor(((p + 0.5) * side) / size));
  // Fit the pose from the unmodified grid, then leave all seams intact.
  return pack(frames, clip.sha256, work, 'follow', locateGrid(frames), undefined, (ink, i) => {
    for (let y = 0; y < size; y++) {
      const offset = (i * side + map[y]) * side;
      for (let x = 0; x < size; x++) {
        const index = y * size + x;
        if ((ink[index] & 15) !== 14) ink[index] = network[offset + map[x]];
      }
    }
  });
}

// Inverse of restartPose in search.mjs. Keep this trajectory in the same
// context as all the other forward candidates for fusion and playback.
function toContext(proposal, clip, { selection, context }) {
  const {
    display: [w, h],
    crop,
  } = selection;
  const sx = context.w / (w * crop.width);
  const sy = context.h / (h * crop.height);
  const lines = proposal.lines.map((line) => {
    const row = line.split(/\s+/);
    const [x, y, edge] = clip.boxes[+row[0]];
    const unit = edge / clip.size;
    row[9] = (x + row[9] * unit - w * crop.x) * sx;
    row[10] = (y + row[10] * unit - h * crop.y) * sy;
    row[11] = row[11] * unit * sx;
    assert(row.slice(9, 12).every(Number.isFinite));
    return row.join(' ');
  });
  return { ...proposal, view: 'context', key: proposal.key + '-context', lines, steadyBoxes: clip };
}

export async function steadyForward({ root, dir, images, initial, note, python, video }, search) {
  const work = fs.mkdtempSync(path.join(dir, 'steady-'));
  try {
    const { stdout } = await promisify(execFile)(python, [
      '-B',
      path.join(import.meta.dirname, 'steady.py'),
      video,
      path.join(root, 'selection.json'),
      path.join(root, 'boxes.json'),
      work,
    ]);
    const report = JSON.parse(stdout);
    note('steady-flow', report);
    if (report.skipped) return;
    const clip = read(path.join(work, 'boxes.json'));
    assert.equal(clip.frameCount, images.context.frames);
    assert.equal(clip.size, 256);
    assert.equal(clip.sha256, report.pixels);
    const follow = observations(work, clip);
    note('steady-observations', follow);
    const head = opening(work, 'follow', follow);
    const model = openingModel(cube);
    const hit = openAnchor(head, model, initial) ?? openPickup(head, model, initial);
    if (!hit) {
      note('missing', { target: 'steady-opening' });
      return;
    }
    const { index, pose: q, weight, agreement } = hit;
    const file = path.join(work, 'opening.anchor');
    const seed = [
      index,
      q.x,
      q.y,
      q.scale,
      q.perspective,
      ...q.right,
      ...q.up,
      ...q.toward,
      initial.join(''),
    ];
    fs.writeFileSync(file, seed.join(' ') + '\n', { flag: 'wx' });
    note('steady-opening', { index, weight, agreement });
    const proposal = await search({ root: work, file, follow, generated: path.join(work, 'follow.bin') });
    if (proposal?.solved) return toContext(proposal, clip, images);
  } finally {
    // Only disposable, generated files in this private work directory.
    for (const basename of ['crop.rgba', 'network.ink', 'follow.bin', 'follow.part', 'follow.head']) {
      fs.rmSync(path.join(work, basename), { force: true });
    }
  }
}
