/** Re-detect the pickup and recover a magnified view when the overview is
 * too small. Only the search itself receives the initial facelet state. */
import { assert, fs, path, opening, read } from './reader-host.mjs';
import { reproject } from './locations.mjs';
import { steadyView, observations } from './sparse-capture.mjs';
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

export async function steadyForward({ root, dir, images, initial, note, cameraRuntime, video }, search) {
  const work = fs.mkdtempSync(path.join(dir, 'steady-'));
  try {
    const report = await steadyView(video, cameraRuntime, root, work);
    note('steady-flow', report);
    if (report.skipped) return;
    const clip = read(path.join(work, 'boxes.json'));
    assert.equal(clip.frameCount, images.follow.frames);
    assert.equal(clip.size, 256);
    assert.equal(clip.sha256, report.pixels);
    const follow = await observations(work, clip, networkRefiner, video, cameraRuntime);
    note('steady-observations', follow);
    const head = opening(work, 'follow', follow);
    const model = openingModel(cube);
    const cue = 'sustained-motion';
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
    const original = read(path.join(root, 'boxes.json'));
    return { ...proposal, view: 'follow', capture: 'stabilized', lines: reproject(proposal.lines, clip, original) };
  } finally {
    // Only disposable, generated files in this private work directory.
    fs.rmSync(path.join(work, 'follow.bin'), { force: true });
    for (const basename of ['crop.rgba', 'network.ink', 'follow.part', 'follow.head']) {
      fs.rmSync(path.join(work, basename), { force: true });
    }
  }
}
