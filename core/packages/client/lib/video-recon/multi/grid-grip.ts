import { camera, viewpoint } from './camera-fit';
import { rigidOrientations } from './cube-geometry';
import { applyTurn, playTurns, type PuzzleGeometry, type Turn, type Vec3 } from './geometry';
import { angleLoss } from './grid-fit';
import { dot, rotate, type CameraPose } from './projection';
import { sameState } from './search';
import type { MultiResult } from './types';

type Sample = NonNullable<MultiResult['diagnostics']>['track'][number];
const acrossTable = camera({ x: 0, y: 0, scale: 1, yaw: 0, pitch: .55, roll: 0, perspective: 0 });

function samplePose(sample: Sample) {
  const [x, y, scale, yaw, pitch, roll, perspective] = sample.pose;
  return camera({ x, y, scale, yaw, pitch, roll, perspective });
}

function transform(grip: Turn, v: Vec3): Vec3 {
  const spin = grip.spins[0];
  return spin ? rotate(v, spin.axis, spin.radians) : v;
}

export function reframe(pose: CameraPose, grip: Turn): CameraPose {
  return {
    ...pose, right: transform(grip, pose.right), up: transform(grip, pose.up), toward: transform(grip, pose.toward),
  };
}

/** The reverse search works in solved colour coordinates. Users normally
 * call the upwards face U even when yellow is on top. Choose the closest
 * single across-the-table frame. Never change axes partway through a solve. */
function pickGrip(rotations: Turn[], samples: Sample[]) {
  const views = samples.filter(s => s.fit > .45).map(samplePose);
  if (views.length < 4) return;
  const stride = Math.max(1, Math.floor(views.length / 36));
  const ranked = rotations.map(grip => {
    let total = 0, count = 0;
    for (let i = 0; i < views.length; i += stride) {
      total += Math.min(2.5, angleLoss(acrossTable, reframe(views[i], grip)));
      count++;
    }
    return { grip, loss: total / count };
  }).sort((a, b) => a.loss - b.loss);
  if (ranked[0].loss > .68 || ranked[1].loss - ranked[0].loss < .14) return;
  return ranked[0].grip;
}

/** Conjugate each exact permutation and its signed intermediate sweep.
 * At 180 degrees, equal permutations alone do not determine direction. */
export function reorientTurns(puzzle: PuzzleGeometry, grip: Turn) {
  const byName = new Map(puzzle.turns.map(turn => [turn.token, turn]));
  const cache = new Map<string, Turn>();
  return (token: string): Turn | undefined => {
    const hit = cache.get(token);
    if (hit) return hit;
    const source = byName.get(token);
    if (!source || source.spins.length !== 1) return;
    const spin = source.spins[0], axis = transform(grip, spin.axis);
    const candidate = puzzle.turns.find(other => {
      const move = other.spins[0];
      return move.slots.length === spin.slots.length
        && Math.abs(dot(axis, move.axis) * move.radians - spin.radians) < 1e-5
        && source.to.every((m, i) => other.to[grip.to[i]] === grip.to[m]);
    });
    if (candidate) cache.set(token, candidate);
    return candidate;
  };
}

function orientSingle(puzzle: PuzzleGeometry, result: MultiResult): MultiResult {
  const d = result.diagnostics;
  if (!d || !/^[4567]/.test(puzzle.id) || !result.moves.length ||
    (result.status !== 'matched' && result.status !== 'inferred' && !result.segment) ||
    !/^(sticker-projection|grid-reduced|grid-opening|grid-sweep)-/.test(d.version)) return result;
  const rotations = rigidOrientations(puzzle);
  const grip = pickGrip(rotations, d.track.filter(s => s.time >= result.moves[0].start && s.time <= result.moves.at(-1)!.end));
  if (!grip?.token) return result;
  const rewrite = reorientTurns(puzzle, grip);
  const moves = [];
  for (const m of result.moves) {
    const turn = rewrite(m.token);
    if (!turn) return result;
    moves.push({ ...m, token: turn.token });
  }
  const before = rotations.find(r => r.token === (result.initialGrip ?? ''));
  if (!before) return result;
  const entry = rotations.find(r => before.to.every((i, j) => r.to[j] === grip.to[i]));
  if (!entry) return result;
  const setup = result.segment?.setup ?? result.scramble;
  const state = playTurns(puzzle, puzzle.parse(setup + ' ' + entry.token));
  const final = playTurns(puzzle, moves.map(m => m.token), state);
  const original = result.segment?.kind === 'prefix'
    ? playTurns(puzzle, puzzle.parse([setup, before.token, ...result.moves.map(m => m.token)].join(' ')))
    : puzzle.solved;
  if (!sameState(final, applyTurn(original, grip))) return result;

  const track = d.track.map((row): Sample => {
    const p = viewpoint(reframe(samplePose(row), grip));
    return { ...row, pose: [p.x, p.y, p.scale, p.yaw, p.pitch, p.roll, p.perspective] };
  });
  const intervals = d.intervals.map(row => ({ ...row, token: row.token && rewrite(row.token)?.token }));
  return { ...result, initialGrip: entry.token || undefined, moves, diagnostics: { ...d, intervals, track } };
}

export function orientGridResult(puzzle: PuzzleGeometry, result: MultiResult): MultiResult {
  const main = orientSingle(puzzle, result);
  if (!result.additionalSegments || !/^[4567]/.test(puzzle.id)) return main;
  return { ...main, additionalSegments: result.additionalSegments.map(part => {
    const { moves, initialGrip, diagnostics } = orientSingle(puzzle, { ...result, ...part });
    return { segment: part.segment, moves, initialGrip, diagnostics };
  }) };
}
