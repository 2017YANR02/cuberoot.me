import { applyTurn, type Turn } from './geometry';
import type { Observation } from './pixels';
import { rotate, type CameraPose, dot } from './projection';
import { puzzle, angleBetween } from './minx-camera';
import type { PathResult } from './minx-sequence';
import { actions } from './minx-track';

const rotations = puzzle.turns.filter((t) => t.rotation);
const wides = puzzle.turns.filter((t) => t.token.includes('++') || t.token.includes('--'));
const shallow = actions.slice(1);
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);
/** Only whole-puzzle rotations may connect a supplied setup to the
 * observed opening. The caller never sees a partial sticker match. */
function rotateSetup(state: Uint8Array, accepts: (value: Uint8Array) => boolean) {
  const queue = [{ state, grip: '' }];
  const seen = new Set<string>();
  for (const row of queue) {
    const key = String.fromCharCode(...row.state.subarray(0, 12));
    if (seen.has(key)) continue;
    if (accepts(row.state)) return row;
    seen.add(key);
    for (const turn of rotations)
      queue.push({ state: applyTurn(row.state, turn), grip: (row.grip + ' ' + turn.token).trim() });
  }
}

export function gripTo(state: Uint8Array, target: Uint8Array) {
  return rotateSetup(state, (v) => same(v, target))?.grip;
}

/** The WCA double-width notation can leave the physical centres turned.
 * Align them before naming any shallow turns tracked in forward order. */
export function alignCenters(state: Uint8Array) {
  return rotateSetup(state, (v) => v.subarray(0, 12).every((c, i) => c === i));
}

function rotated(pose: CameraPose, turn: Turn, fraction: number): CameraPose {
  const { axis, radians } = turn.spins[0];
  const spin = radians * fraction;
  return {
    ...pose,
    right: rotate(pose.right, axis, spin),
    up: rotate(pose.up, axis, spin),
    toward: rotate(pose.toward, axis, spin),
  };
}
/** A single continuous double turn sometimes has an observed
 * intermediate position. Preserve both ends of its time interval. */
export function groupFifths(raw: PathResult['evidence']['moves'], frames: { time: number }[]) {
  const moves = [];
  for (let i = 0; i < raw.length; i++) {
    const m = raw[i],
      next = raw[i + 1];
    let earliest = m.step,
      latest = m.step;
    let action = m.turn;
    let { fit, margin, historyGain, localGain } = m;
    if (
      next &&
      next.turn === action &&
      !action.token.includes('2') &&
      Math.abs(frames[m.step].time - frames[next.step].time) < 0.155
    ) {
      const double = shallow.find((a) => a.token.includes('2') && a.token.replace('2', '') === action.token);
      if (double) {
        action = double;
        earliest = Math.min(m.step, next.step);
        latest = Math.max(m.step, next.step);
        fit = (fit + next.fit) * 0.5;
        margin = Math.min(margin, next.margin);
        historyGain += next.historyGain;
        localGain += next.localGain;
        i++;
      }
    }
    moves.push({ action, earliest, latest, fit, margin, historyGain, localGain });
  }
  return moves;
}

/** Recover a wide WCA move only when the centre motion also accounts
 * for the rotation. Conjugate earlier turns and camera bases into the
 * reported frame so playback and independent puzzle replay agree. */
export function writeTurns(t: PathResult, frames: Observation[]) {
  const { chain, evidence } = t;
  const start = chain.at(-1)!.k,
    finish = chain[0].k;
  const poses = chain.map((r) => r.pose).reverse();
  const moves = groupFifths(evidence.moves, frames);
  let map = actions[0].to;
  const intervals = [];
  const setup: string[] = [];
  for (let i = 0; i < moves.length; i++) {
    const { action, earliest, latest, fit, margin, historyGain, localGain } = moves[i];
    const before = moves[i + 1]?.latest,
      after = moves[i - 1]?.earliest;
    let first = Math.max(start, earliest - 1);
    let last = Math.min(finish, latest + 2);
    let reported = shallow.find((a) => action.to.every((dst, src) => a.to[map[src]] === map[dst]));
    if (!reported) return;
    const c = action.spins[0],
      s = reported.spins[0];
    const wide = wides.find(
      (a) => Math.abs(a.spins[0].radians + s.radians) < 1e-5 && dot(a.spins[0].axis, s.axis) > 0.9999,
    );
    if (wide) {
      const from = Math.max(start, earliest - 2, before == null ? start : before + 1);
      const to = Math.min(finish, latest + 3, after ?? finish);
      const pre = chain[finish - from].pose,
        post = chain[finish - to].pose;
      if (Math.abs(c.radians) > 2 && angleBetween(pre, rotated(post, action, 1)) < 0.62) {
        first = from;
        last = to;
        const next = new Uint16Array(map.length);
        for (let k = 0; k < map.length; k++) next[action.to[k]] = wide.to[map[k]];
        map = next;
        reported = wide;
        for (let j = start; j < last; j++) {
          const fraction = Math.min(
            1,
            (frames[last].time - frames[j].time) / (frames[last].time - frames[first].time),
          );
          poses[j - start] = rotated(poses[j - start], wide, fraction);
        }
      }
    }
    const a =
      before == null
        ? frames[first].time
        : Math.max(frames[first].time, (frames[before + 1].time + frames[earliest].time) / 2);
    const b =
      after == null
        ? frames[last].time
        : Math.min(frames[last].time, (frames[latest + 1].time + frames[after].time) / 2);
    const token = reported.inverse;
    setup.push(reported.token);
    const peak = first + Math.floor((last - first + 1) / 2);
    intervals.push({
      token,
      fit,
      margin,
      gain: localGain,
      historyGain,
      from: first - start,
      to: last - start,
      peak: peak - start,
      start: a,
      end: b,
    });
  }
  intervals.reverse();
  return {
    intervals,
    poses,
    setup: setup.join(' '),
    moves: intervals.map(({ token, start, end }) => ({ token, start, end, uncertain: false })),
  };
}
