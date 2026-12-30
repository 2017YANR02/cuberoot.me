// Adapt a local camera trace to the same replay contract as the web worker.
// Never substitute a search result for an input scramble. Validate the
// exported notation one step at a time before giving it to the editor.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { applyTurn } from '../../../lib/video-recon/multi/geometry.ts';
import { viewpoint } from '../../../lib/video-recon/multi/camera-fit.ts';
import { cropPixels } from '../../../lib/video-recon/engine/source-crop.ts';
import { advance, cube, G, inverse, tokens, turns } from './turns.mjs';
import { read, sha } from './observe.mjs';

function timeline(result, frameTimes) {
  const ending = result.items.at(-1).after;
  const grip = G.find((g) => applyTurn(cube.solved, g).join('') === ending);
  assert(grip, 'Incomplete ending');
  const setup = result.scramble || [grip.token, inverse(result.words)].filter(Boolean).join(' ');
  let state = advance(cube.solved, setup);
  assert.equal(state.join(''), result.initial);
  let prior = result.metadata.start,
    count = 0;
  const moves = [];
  for (const item of result.items) {
    // A reorientation and the turn it accompanies can occupy one frame.
    // Distribute the time over these tokens without adding a frame to the clip.
    const parts = tokens(item.token);
    const at = frameTimes[item.i];
    assert(at >= prior && Math.abs(item.at - at) < 0.001);
    const from = Math.max(
      prior,
      ['compact-half', 'rapid-half'].includes(item.interpretation)
        ? (frameTimes[item.fromIndex - 1] ?? result.metadata.start)
        : result.metadata.frameTimes
          ? (frameTimes[item.i - parts.length] ?? result.metadata.start)
          : at - 0.04 * parts.length,
    );
    // Occluded turns can be constrained by two independent states. Valid
    // endpoints alone cannot establish which fingers or order were used.
    const gap = result.occlusion;
    const uncertain = !!item.uncertain || item.reason === 'occluded' ||
      !!(gap && item.i >= gap.first && item.i < gap.after);
    const estimated =
      uncertain ||
      item.estimated ||
      item.interpretation ||
      item.reason ||
      item.alignment ||
      item.fit < 0.5 ||
      parts.length > 1 ||
      at === prior;
    for (const [k, token] of parts.entries()) {
      const end = k === parts.length - 1 ? at : from + ((at - from) * (k + 1)) / parts.length;
      const turn = turns.get(token);
      state = applyTurn(state, turn);
      if (!turn.rotation) count++;
      moves.push({
        token,
        start: k ? prior : from,
        end,
        uncertain,
        ...(estimated && { inferredTiming: true }),
      });
      prior = end;
    }
    assert.equal(state.join(''), item.after, 'Playback state mismatch');
  }
  assert.equal(count, result.count);
  assert.equal(state.join(''), ending);
  return { moves, scramble: setup, status: result.scramble ? 'matched' : 'inferred' };
}

function diagnostics(dir, result, selection, frameTimes) {
  const root = path.dirname(dir);
  const [width, height] = selection.display;
  const area = cropPixels(selection.crop, width, height) ?? { x: 0, y: 0, width, height };
  const full = read(path.join(root, 'context.json'));
  const zoom = read(path.join(root, 'boxes.json'));
  const ranked = read(path.join(dir, 'ranked.json'));
  const { f, r, i: split } = result.example;
  const rows = new Map();
  for (const key of [f, r].filter(Boolean)) {
    assert(/^[a-z][a-z0-9-]*$/.test(key));
    const meta = read(path.join(dir, key + '.json'));
    const data = fs.readFileSync(path.join(dir, key + '.dat'), 'utf8');
    assert.equal(sha(data), meta.digest);
    for (const line of data.trim().split('\n')) {
      const cells = line.split(/\s+/),
        i = Number(cells[0]);
      if (r && (key === r ? i <= split : i > split)) continue;
      const p = cells.slice(9, 22).map(Number);
      const [x, y, w] = zoom.boxes[i];
      const wide = meta.view === 'context';
      const sx = wide ? area.width / full.w : w / zoom.size;
      const sy = wide ? area.height / full.h : sx;
      rows.set(i, {
        x: (wide ? area.x : x) + p[0] * sx,
        y: (wide ? area.y : y) + p[1] * sy,
        scale: p[2] * sx,
        perspective: p[3],
        right: p.slice(4, 7),
        up: p.slice(7, 10),
        toward: p.slice(10, 13),
        fit: Number(cells[3]),
        mass: Number(cells[4]),
        paint: cells.at(-1),
      });
    }
  }
  let prior,
    j = 0,
    paint = result.initial;
  const track = [];
  for (const [i, time] of frameTimes.entries()) {
    while (j < result.items.length && result.items[j].i <= i) paint = result.items[j++].after;
    const row = rows.get(i);
    // In a grouped gesture, avoid combining a different cube orientation
    // with the rewritten state. The viewer holds the last supported view.
    if (!row || row.paint !== paint || row.mass <= 0) continue;
    const v = viewpoint(row, prior);
    const pose = [v.x, v.y, v.scale, v.yaw, v.pitch, v.roll, v.perspective];
    assert(pose.every(Number.isFinite));
    const motion = prior ? Math.hypot(v.x - prior.x, v.y - prior.y) : 0;
    track.push({ time, pose, fit: row.fit, motion });
    prior = v;
  }
  const trace = read(path.join(dir, 'trace.json'));
  const last = read(path.join(dir, (r || f) + '.json'));
  const log = last.finish ?? trace.find((t) => t.label === 'finish-' + last.view)?.summary ?? '';
  const anchor = Number(/\bbest (\d+)/.exec(log)?.[1]);
  const finishScore = Number(/\bfit ([\d.]+)/.exec(log)?.[1]);
  assert(Number.isInteger(anchor) && Number.isFinite(finishScore));
  return {
    version: 'four-local-v1',
    followCrops: zoom.boxes.map(([x, y, side]) => ({
      x: x / width,
      y: y / height,
      width: side / width,
      height: side / height,
    })),
    width,
    height,
    anchor,
    finishScore,
    track,
    intervals: result.items
      .filter((t) => t.turn)
      .map((t) => ({
        from: Math.max(0, (['compact-half', 'rapid-half'].includes(t.interpretation) ? t.fromIndex : t.i) - 1),
        to: t.i,
        peak: t.i,
        token: t.token,
        fit: t.fit,
      })),
    candidates: ranked.combinations,
    alternatives: ranked.ratings.length,
  };
}

export function playback(output, { notation = 'detailed' } = {}) {
  assert(['detailed', 'raw', 'compact'].includes(notation));
  const dir = path.dirname(output),
    original = read(output),
    variant = notation === 'detailed' ? undefined : original[notation],
    result = variant ? { ...original, ...variant } : original;
  const { frames, offset, elapsedMs } = result.metadata;
  const selection = read(path.resolve(dir, '../selection.json'));
  const frameTimes =
    result.metadata.frameTimes ??
    Array.from({ length: frames }, (_, i) => +(offset + (selection.first + i) / 25).toFixed(6));
  const common = { event: '444', puzzle: '444', frames, frameTimes, elapsedMs };
  if (result.status !== 'candidate') {
    const issue =
      { 'no-finish': 'no-finish', 'ambiguous-initial-state': 'ambiguous', 'no-opening': 'no-puzzle' }[
        result.reason
      ] ?? 'inconsistent';
    return { ...common, status: 'failed', issue, moves: [], coverage: 0, scramble: result.scramble ?? '' };
  }
  const verified = timeline(result, frameTimes);
  const data = diagnostics(dir, result, selection, frameTimes);
  const coverage = data.track.filter((t) => t.fit >= 0.32).length / frames;
  return { ...common, ...verified, coverage, diagnostics: data };
}
