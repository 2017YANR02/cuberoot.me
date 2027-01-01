import { assert } from './reader-host.mjs';
import { fitGrid } from '../../../lib/video-recon/multi/grid-fit.ts';
import { locateFinishedCubes } from '../../../lib/video-recon/multi/locator-finish.ts';
import { cubePoseVariants } from '../../../lib/video-recon/multi/locator-orientation.ts';
import { evidenceOf, fixedReadout, samplingCaps } from '../../../lib/video-recon/multi/evidence.ts';
import { openTrack } from '../../../lib/video-recon/multi/grid-open-locate.ts';
import { cube, G } from './turns.mjs';

// Inspection is separate evidence for choosing between plausible pickups.
// Its frames never share a clock or a move index with the selected solve.
export function inspectionWindow(start) {
  const rate = 12;
  const n = Math.min(96, Math.floor((start - .12) * rate));
  if (n >= 38) return { rate, n, from: start - .12 - n / rate };
}

export function geometry() {
  const body = [];
  for (const s of cube.slots) body.push([...s.center, ...s.normal].join(' '));
  body.push(String(G.length));
  for (const g of G) body.push(Array.from(g.to).join(' '));
  const actions = cube.turns.filter((t) => !t.rotation && !t.setupOnly);
  body.push(String(actions.length));
  for (const t of actions) {
    const { axis, radians, slots } = t.spins[0],
      k = axis.findIndex((x) => x !== 0);
    const layers = slots.map((j) => Math.max(0, Math.min(3, Math.floor(2 + (4 / 3) * cube.slots[j].center[k]))));
    body.push(
      [t.token, k, Math.min(...layers), Math.max(...layers), Math.round(radians / (Math.PI / 2)), ...t.to].join(
        ' ',
      ),
    );
  }
  return body.join('\n') + '\n';
}
// Playback may need a clear view just after the last flick. A solver
// anchor is selected for temporal continuity and can precede that view.
// Use the same sampled grid. None of these scores enters the move search.
const caps = samplingCaps(cube);
function finishView(frame, poses, typical) {
  let best;
  for (const base of poses) {
    if (Math.hypot(base.x - frame.width / 2, base.y - frame.height / 2) > typical * .8) continue;
    for (const pose of cubePoseVariants(base)) {
      const grid = fixedReadout(cube, caps, openTrack(frame, pose));
      const { score, agreement, mass } = evidenceOf(cube.solved, grid);
      if (agreement < .9 || mass < 12 || (best && score <= best.score)) continue;
      const faces = new Float32Array(6);
      for (let i = 0; i < 96; i++) faces[i >> 4] += Math.max(0, grid.values[i * 6 + (i >> 4)] + .62 * grid.counts[i]);
      if (faces.filter(value => value >= 4).length >= 2) best = { pose, score, fit: agreement };
    }
  }
  return best;
}

// The binary layout and opening grids must stay byte-for-byte identical.
// The browser also sends the small metadata records to the Python tracker.
export function encodeViews(frames, name, loc, fitted, refineInk, push) {
  const w = frames[0].width,
    h = frames[0].height;
  assert(loc.typical > 15 && Number.isFinite(loc.typical), 'Cube too small to fit the 4x4 grid');
  const finishViews = [];
  const emit = (...values) => {
    assert(values.every(Number.isFinite));
    push(new Uint8Array(Float32Array.from(values).buffer), true);
  };
  emit(frames.length, w, h, loc.typical);
  for (const [i, f] of frames.entries()) {
    assert(f.width === w && f.height === h && f.ink.length === w * h && f.light.length === w * h);
    const seed = loc.seeds[i],
      spot = loc.spots[i];
    const poses = [
      ...(fitted?.[i] ?? fitGrid(f, 4, spot, seed, loc.typical)),
      seed?.pose,
      seed?.refined,
      ...f.candidates.flatMap((c) => [c.pose, c.refined]),
      ...(i >= frames.length - 38 ? locateFinishedCubes(f, 4, loc.typical).map((c) => c.pose) : []),
    ].filter((s) => s && (s.scale * 3) / loc.typical > 0.54 && (s.scale * 3) / loc.typical < 1.88);
    emit(
      f.time,
      spot.x,
      spot.y,
      spot.size,
      seed?.x ?? spot.x,
      seed?.y ?? spot.y,
      seed?.size ?? spot.size,
      poses.length,
    );
    for (const p of poses) emit(p.x, p.y, p.scale, p.perspective, ...p.right, ...p.up, ...p.toward);
    // Refine sticker probabilities only after estimating pose, so a new
    // color model cannot change the geometry it is being evaluated on.
    if (refineInk) refineInk(f.ink, i);
    if (name === 'follow' && i >= frames.length - 38) {
      const view = finishView(f, poses, loc.typical);
      if (view) finishViews.push({ i, ...view });
    }
    push(f.ink);
    push(f.light);
  }
  return { ...(finishViews.length && { finishViews }), frames: frames.length, w, h, typical: loc.typical };
}
