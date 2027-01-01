/** Recover a single pickup turn only when a measured scramble and a
 * sustained held state from a solved-end scan constrain it. */
import { assert, fs, path, read, write, sha } from './reader-host.mjs';
import { expandedView } from './capture-host.mjs';
import { applyTurn } from '../../../lib/video-recon/multi/geometry.ts';
import { cube, G, turns } from './turns.mjs';
import { fuse } from './fuse.mjs';
import { locations } from './locations.mjs';
import { inferReverse } from './reverse/index.mjs';

const median = (xs) => xs.toSorted((a, b) => a - b)[xs.length >> 1];
const clip = (x, max) => Math.max(0, Math.min(x, max));

// Keep following the detected moving cube. Smooth size without shrinking
// around fingers, leaving enough room for a corner to swing out of the box.
function expanded(original, display) {
  const { a, z, size, fps, measured } = original;
  const [w, h] = display;
  assert(measured.length === z - a && measured.length > 0);
  const width = median(measured.map((t) => t[2]));
  const boxes = measured.map(([x, y, d], i) => {
    const near = measured.slice(Math.max(i - 3, 0), i + 4);
    const cx = (x + median(near.map((t) => t[0]))) / 2;
    const cy = (y + median(near.map((t) => t[1]))) / 2;
    const span = Math.max(1.6 * width, 1.5 * median(near.map((t) => t[2])), 1.27 * d);
    const side = Math.min(w, h, Math.max(4, 2 * Math.round(span / 2)));
    return [clip(Math.round(cx - side / 2), w - side), clip(Math.round(cy - side / 2), h - side), side];
  });
  return { a, z, size, fps, measured, boxes };
}

function reproject(lines, wide, original) {
  return lines.map((line) => {
    const cells = line.split(/\s+/);
    const i = Number(cells[0]);
    const [x, y, w] = wide.boxes[i];
    const [a, b, d] = original.boxes[i];
    const ratio = (w * original.size) / (d * wide.size);
    cells[9] = String(((x - a) * original.size) / d + Number(cells[9]) * ratio);
    cells[10] = String(((y - b) * original.size) / d + Number(cells[10]) * ratio);
    cells[11] = String(Number(cells[11]) * ratio);
    return cells.join(' ');
  });
}

function openingPlateau(start, reverse, earliest, fps) {
  const one = new Map();
  const grips = new Set(G.map((g) => applyTurn(start, g).join('')));
  for (const move of turns.values()) {
    if (move.rotation || move.setupOnly) continue;
    const after = applyTurn(start, move);
    for (const g of G) {
      const key = applyTurn(after, g).join('');
      if (grips.has(key)) continue;
      const cost = move.token.length + (move.token.includes('w') ? 1 : 0);
      if (!(one.get(key)?.cost <= cost)) one.set(key, { cost, token: move.token, after: after.join('') });
    }
  }
  const edge = earliest + Math.ceil(0.65 * fps);
  const bands = [];
  for (const line of reverse.lines.slice().reverse()) {
    const fields = line.split(/\s+/);
    const i = +fields[0];
    if (i <= earliest) continue;
    if (i > edge + Math.ceil(0.3 * fps)) break;
    const state = fields.at(-1);
    if (grips.has(state) && +fields[3] > 0.7) return;
    const op = one.get(state);
    if (!op) continue;
    let group = bands.at(-1);
    if (!group || group.state !== state || i !== group.last + 1) {
      group = { first: i, last: i, op, state, scores: [] };
      bands.push(group);
    }
    group.last = i;
    if (+fields[4] >= 8) group.scores.push(+fields[3]);
  }
  const stable = bands.filter(
    (b) =>
      b.first <= edge &&
      b.scores.filter((f) => f >= 0.64).length >= Math.max(3, Math.ceil(0.06 * fps)) &&
      b.scores.reduce((a, b) => a + b, 0) >= 0.68 * b.scores.length,
  );
  return stable.length === 1 ? stable[0] : undefined;
}
function fromOpening(start, reverse, anchor, fps) {
  const band = openingPlateau(start, reverse, +anchor[0], fps);
  if (!band) return;
  const { first, last, op } = band;
  const lines = [];
  // Empty samples carry zero mass. The viewer must hold the last observed
  // orientation across the gap instead of displaying an invented pose.
  const i0 = Number(anchor[0]);
  for (let i = i0; i <= first; i++) {
    const atEnd = i === first;
    lines.push(
      [
        i,
        (i / 25).toFixed(5),
        atEnd ? op.token : '-',
        0,
        0,
        0,
        0,
        0,
        0,
        ...anchor.slice(1, 14),
        atEnd ? op.after : start.join(''),
      ].join(' '),
    );
  }
  const prefix = { key: 'recovered-start', reverse: false, view: 'context', lines };
  const scored = fuse(start, [prefix, reverse]);
  const b = scored.best;
  if (!b || b.example.r !== reverse.key || b.example.i !== first) return;
  const step = b.items.find((t) => t.turn);
  if (!step || step.i !== first) return;
  Object.assign(step, { estimated: true, uncertain: true, reason: 'opening-interval' });
  return { scored, prefix, first, last };
}
function storeTrack(dir, track, diagnostics) {
  const raw = track.lines.join('\n') + '\n';
  fs.writeFileSync(path.join(dir, track.key + '.dat'), raw);
  write(path.join(dir, track.key + '.json'), {
    key: track.key,
    reverse: track.reverse,
    view: track.view,
    digest: sha(raw),
    ...diagnostics,
  });
}

// Reuse the ordinary grid observation, reverse reader, action merger, and
// segmenter. No database lookup or comparison with a reference occurs here.
export async function wideOpening({ root, dir, images, video, python, start, tracks, anchors, starts, note }) {
  const anchorView = ['context', 'follow'].find(
    (v) => starts[v] && anchors[v]?.agreement >= 0.8 && anchors[v].weight >= 0.65,
  );
  if (!anchorView) return;
  const anchor = fs.readFileSync(starts[anchorView], 'utf8').trim().split(/\s+/);
  assert.equal(anchor.at(-1), start.join(''));
  const { selection } = images;
  const { start: from, end: to } = read(path.join(root, 'source.json'));
  const frames = selection.frames;
  const fps = frames / (to - from);
  if (!Number.isFinite(fps) || fps < 20 || fps > 145 || frames < 75 || frames > 2400) return;
  const original = read(path.join(root, 'boxes.json'));
  const wide = expanded(original, selection.display);
  const dest = fs.mkdtempSync(path.join(dir, 'wide-grid-'));
  try {
    write(path.join(dest, 'boxes.json'), wide);
    write(path.join(dest, 'selection.json'), selection);
    note('expanded-follow', { frames, source: anchorView, atFrame: +anchor[0] });
    const field = await expandedView(video, python, dest);
    const guide = locations(dest, 'follow', field, path.join(dest, 'guide'));
    // Start with the native tracker's layer-slip and early-motion defaults.
    // The tighter, immediate-start search remains available if neither a
    // direct join nor a supported pickup can be found on that trajectory.
    for (const [variant, physics] of [
      ['expanded', { EARLYDELAY: 5, SLIP: 6, FALL: 3, SIDEWIDE: 1.07 }],
      ['expanded-quick', { EARLYDELAY: 0 }],
    ]) {
      let finish;
      const result = await inferReverse({
        root,
        out: dest,
        view: 'follow',
        detector: 'direct',
        key: variant,
        mask: path.join(dest, 'follow.bin'),
        guide,
        rate: +(fps / 25).toFixed(6),
        exactRate: true,
        beam: 288,
        camera: 20,
        style: 3,
        env: {
          SLOW: '1.0',
          HULL: '1.6',
          SIDE: '1.03',
          PERSIST: '.018',
          BREAK: '.85',
          GAIN: '.84',
          HIDDEN: 0,
          ...physics,
        },
        costs: [1.42, 1.25, 3.5, 0.16, 1.4, 0.55, 0.75, 18],
        log: (label, row) => {
          if (label === 'reverse-finish') finish = row.summary;
          note('wide-' + label, row);
        },
      });
      if (!result?.finishedSolved || !finish) continue;
      const reverse = {
        key: variant + '-end',
        view: 'follow',
        reverse: true,
        lines: reproject(result.lines, wide, original),
      };
      const evidence = read(result.record);
      storeTrack(dir, reverse, { proof: evidence, finish });
      const joined = fuse(start, [...tracks, reverse]);
      if (joined.best) {
        tracks.push(reverse);
        return joined;
      }
      const attempt = fromOpening(start, reverse, anchor, fps);
      if (!attempt) continue;
      const { scored, prefix, first, last } = attempt;
      prefix.view = anchorView;
      const opening = {
        registered: +anchor[0],
        first,
        last,
        source: anchorView,
        inferred: scored.best.items.find((t) => t.turn).token,
      };
      storeTrack(dir, prefix, { opening });
      tracks.push(reverse, prefix);
      note('estimated-first-step', opening);
      return scored;
    }
  } finally {
    // This is a private, newly created image cache. Both trajectories,
    // measurements, and the confirmation hashes remain in the run log.
    fs.rmSync(dest, { recursive: true, force: true });
  }
}
