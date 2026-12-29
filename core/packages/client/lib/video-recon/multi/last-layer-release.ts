import type { PuzzleGeometry } from './geometry';
import { angleLoss } from './grid-fit';
import type { GridFrame } from './grid-observation';
import { gridAgreement, observeGrid, reduced, type GridEvidence } from './grid-readout';
import { gridTrajectory } from './grid-trajectory';
import { support, type LayerSampler } from './last-layer-pose';
import type { Observation } from './pixels';

/** A released cube may leave the image before a sustained plateau.
 * Require two distinct views with coherent rigid motion and matching
 * interiors and borders. An isolated flash or a static logo cannot win. */
function release(rows: GridEvidence[], sampler: LayerSampler) {
  const observations = [];
  for (let i = Math.max(12, rows.length - 55); i < rows.length; i++) {
    const row = rows[i], base = gridAgreement(row, reduced.solved);
    if (base.faces < 2 || base.fit < .60 || base.coverage < .48 || row.centerScore < .26 * row.mass) continue;
    const { fit, score, pose } = sampler.refine(row, reduced.solved);
    if (fit < .91 || score < .36) continue;
    const probe = sampler.probe(row, pose);
    if (probe.mass < 8 || probe.mass < .56 * probe.visible) continue;
    const confidence = support(probe, reduced.solved) / probe.mass;
    if (confidence >= .82) observations.push({ i, pose, confidence, raw: base.fit });
  }
  let best;
  for (let i = 1; i < observations.length; i++) {
    const a = observations[i - 1], b = observations[i];
    if (b.i - a.i > 2 || rows[b.i].frame.time - rows[a.i].frame.time > .10) continue;
    const p = a.pose, q = b.pose;
    const shift = Math.hypot(p.x - q.x, p.y - q.y) / (3 * p.scale);
    const confidence = (a.confidence + b.confidence) / 2;
    if (shift < .08 || shift > .95 || Math.abs(Math.log(p.scale / q.scale)) > .30 ||
        angleLoss(p, q) > .8 || confidence < .88) continue;
    const quality = .5 * confidence + .25 * (a.raw + b.raw);
    if (!best || quality > best.quality) best = { anchor: a.i, confidence, quality, plateau: true };
  }
  return best;
}

/** Locate a small cube in front of bright posters, clothing and badges.
 * Suppression is confined to pose proposals. Final checks always return
 * to the original, unmasked camera samples. */
function foreground(frames: GridFrame[], from: number, until: number) {
  const size = frames[0].ink.length, bins = new Uint8Array(size * 6);
  let count = 0;
  for (let i = 0; i < frames.length; i += 4) {
    count++;
    const { ink } = frames[i];
    for (let j = 0; j < size; j++) {
      const color = ink[j] & 15;
      if (color < 6) bins[6 * j + color]++;
    }
  }
  return frames.slice(from, until).map(frame => {
    const ink = frame.ink.slice();
    for (let i = 0; i < size; i++) {
      const c = ink[i] & 15, y = frame.light[i];
      if (c >= 6) continue;
      if (bins[6 * i + c] > .64 * count || c === 3 && y < 160 || c === 0 && y < 158 ||
          c === 4 && y < 112 && ink[i] < 208) ink[i] = 15;
    }
    return { ...frame, ink };
  });
}

function hasCandidates(frame: Observation): frame is GridFrame {
  return 'candidates' in frame && Array.isArray(frame.candidates);
}

export function releasedLayer(
  source: GridEvidence[], puzzle: PuzzleGeometry, sampler: LayerSampler, progress: (fraction: number) => void,
) {
  const terminal = release(source, sampler);
  if (!terminal) return;
  const frames = source.map(r => r.frame);
  if (!frames.every(hasCandidates) || frames.some(f => f.width !== frames[0].width || f.height !== frames[0].height)) return;
  const from = Math.max(0, terminal.anchor - 60);
  const masked = foreground(frames, from, terminal.anchor + 3);
  const track = gridTrajectory(masked, Number(puzzle.id[0]), progress);
  if (!track || track.length !== masked.length) return;
  const rows = source.slice();
  rows.splice(from, track.length, ...observeGrid(puzzle, track));
  const original = rows.map((r, i) => ({ ...r, frame: frames[i] }));
  return { terminal, rows, original, from };
}
