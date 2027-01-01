/** Re-detect the pickup and recover a magnified view when the overview is
 * too small. Only the search itself receives the initial facelet state. */
import { assert, fs, path, opening, read } from './reader-host.mjs';
import { steadyView, observations } from './capture-host.mjs';
import { openAnchor } from '../../../lib/video-recon/multi/grid-open-locate.ts';
import { openingModel } from '../../../lib/video-recon/multi/grid-open-votes.ts';
import { openPickup } from './open.mjs';
import { cube } from './turns.mjs';

function networkRefiner(network, size, count) {
  const side = Math.sqrt(network.length / count);
  assert.equal(side, 112);
  const map = Array.from({ length: size }, (_, p) => Math.floor(((p + 0.5) * side) / size));
  // Fit the pose from the unmodified grid, then leave all seams intact.
  return (ink, i) => {
    for (let y = 0; y < size; y++) {
      const offset = (i * side + map[y]) * side;
      for (let x = 0; x < size; x++) {
        const index = y * size + x;
        if ((ink[index] & 15) !== 14) ink[index] = network[offset + map[x]];
      }
    }
  };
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
  let retained = false;
  try {
    const report = await steadyView(video, python, root, work);
    note('steady-flow', report);
    if (report.skipped) return;
    const clip = read(path.join(work, 'boxes.json'));
    assert.equal(clip.frameCount, images.context.frames);
    assert.equal(clip.size, 256);
    assert.equal(clip.sha256, report.pixels);
    const follow = await observations(work, clip, networkRefiner, video, python);
    note('steady-observations', follow);
    const head = opening(work, 'follow', follow);
    const model = openingModel(cube);
    const cue = images.profile === 'steady' ? 'sustained-motion' : 'after-hold';
    const hit = openAnchor(head, model, initial, cue) ?? openPickup(head, model, initial);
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
    if (!proposal?.solved) return;
    if (images.profile !== 'steady') return toContext(proposal, clip, images);
    // The upright crop has its own sticker probabilities and camera axes.
    // Keep both for the single-view phase and timing probes.
    retained = true;
    return { ...proposal, steady: { work, clip, follow } };
  } finally {
    // Only disposable, generated files in this private work directory.
    if (!retained) fs.rmSync(path.join(work, 'follow.bin'), { force: true });
    for (const basename of ['crop.rgba', 'network.ink', 'follow.part', 'follow.head']) {
      fs.rmSync(path.join(work, basename), { force: true });
    }
  }
}
