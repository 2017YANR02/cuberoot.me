import { assert, bytes, json, text, write } from '../../../../scripts/video-recon-data/nxn/job.mts';
import { searchGeometry } from '../../../../scripts/video-recon-data/nxn/search-geometry.mts';
import type { Files } from '../../../../scripts/video-recon-data/nxn/shared.mts';
import { applyTurn, playTurns, type Turn } from '../geometry';
import { sameState } from '../search';
import { round } from './vision';

type Event = { frame: number; token: string; side: number; span: number[] };
type Edit = Event & { raw: string; axis: number[]; width: number };
type Trial = { version: string; rows: string[][][]; votes: Float32Array[]; previous: number; window: Uint8Array };
type Candidate = { trial: Trial; moves: Edit[]; gain: number };
// The reader names both half-turn directions with the same canonical token.
const flip = (turn: Turn) => turn.inverse.replace(/2'$/, '2');
const labels = ['forward', 'reverse'];
const key = (s: Uint8Array) => String.fromCharCode(...s);

// Consider at most two missing turns, strictly between observed moves. Work
// backwards through the suffix so that both proposals use the same frame.
function propose(
  initial: Uint8Array,
  goal: Uint8Array,
  turns: Map<string, Turn>,
  events: Event[],
  fps: number,
  error: number,
) {
  const choices = Array.from(turns.values()).filter((t) => !t.rotation && !t.setupOnly);
  let state = initial;
  const before = events.map(({ token }) => {
    const prior = state;
    if (token !== '-') state = applyTurn(state, turns.get(token)!);
    return prior;
  });
  if (state.reduce((n, c, i) => n + Number(c !== goal[i]), 0) !== error) return [];
  const future = new Map<string, Event[]>(),
    options: Event[][] = [];
  let suffix = Uint16Array.from(goal, (_, i) => i);
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i];
    if (e.token === '-' && e.frame > events[0].frame && e.frame < events.at(-1)!.frame) {
      const expected = goal.slice();
      suffix.forEach((j, k) => {
        expected[j] = goal[k];
      });
      const next: [string, Event][] = [];
      for (const turn of choices) {
        const option = { ...e, token: turn.token };
        const left = applyTurn(before[i], turn);
        const end = goal.map((_, j) => left[suffix[j]]);
        if (!sameState(end, state)) {
          if (sameState(end, goal)) options.push([option]);
          for (const other of future.get(key(end)) ?? [])
            if (other.frame - e.frame <= 2 * fps) options.push([option, other]);
          if (options.length > 100) return [];
        }
        const needed = goal.map((_, j) => expected[turn.to[suffix[j]]]);
        if (!sameState(needed, goal)) next.push([key(needed), option]);
      }
      for (const [k, option] of next) {
        if (!future.has(k)) future.set(k, []);
        future.get(k)!.push(option);
      }
    }
    if (e.token !== '-') {
      const to = turns.get(e.token)!.to;
      const inverse = to.slice();
      to.forEach((d, j) => {
        inverse[d] = j;
      });
      suffix = suffix.map((j) => inverse[j]);
    }
  }
  return options;
}
function agrees(a: Candidate, b: Candidate, fps: number) {
  return (
    a.trial.version !== b.trial.version &&
    a.moves.length === b.moves.length &&
    a.moves.every((p, i) => {
      const q = b.moves[i];
      return (
        p.width === q.width &&
        Math.abs(p.frame - q.frame) <= fps * 0.16 &&
        Math.hypot(...p.axis.map((v, j) => v - q.axis[j])) <= 0.65
      );
    })
  );
}
function support(votes: Float32Array, m: number, t: number, state: Uint8Array) {
  return state.reduce((sum, v, i) => sum + votes[(t * m + i) * 6 + v], 0);
}
function evaluate(trial: Trial, options: Event[][], meet: number, turns: Map<string, Turn>, m: number) {
  const eligible: Candidate[] = [];
  for (const edits of options) {
    const moves: Edit[] = [];
    let gain = 0,
      wins = 0,
      losses = 0,
      min = Infinity;
    for (let side = 0; side < 2; side++) {
      const rows = trial.rows[side],
        votes = trial.votes[side];
      const fix = new Map<number, string>(),
        start = Number(rows[0][0]),
        last = Math.abs(meet - start);
      for (const e of edits.filter((v) => v.side === side)) {
        const step = Math.abs(e.frame - start),
          turn = turns.get(e.token)!;
        if (step <= 0 || step >= last || rows[step][1] !== '-') {
          min = -Infinity;
          break;
        }
        const raw = side ? flip(turn) : e.token;
        const { axis, mask, quarters } = turn.cube!;
        const camera = [0, 1, 2].map((k) => round(Number(rows[step][11 + 3 * k + axis]) * quarters * 1e4) / 1e4);
        moves.push({ ...e, raw, axis: camera, width: mask.toString(2).replaceAll('0', '').length });
        fix.set(step, raw);
      }
      if (!fix.size) continue;
      const first = Math.min(...fix.keys());
      let state: Uint8Array = Uint8Array.from(rows[first - 1][20], Number);
      for (let i = first; i <= last; i++) {
        const row = rows[i],
          frame = Number(row[0]),
          token = fix.get(i) ?? row[1];
        if (token !== '-') state = applyTurn(state, turns.get(token)!);
        const change = support(votes, m, frame, state) - support(votes, m, frame, Uint8Array.from(row[20], Number));
        gain += change;
        if (change > 0.65) wins++;
        if (change < -0.65) losses++;
        min = Math.min(min, change);
      }
    }
    gain = round(gain * 1e4) / 1e4;
    if (gain > 3 && wins >= 3 && losses * 3 < wins && round(min * 1e3) / 1e3 > -1.6)
      eligible.push({ trial, moves: moves.sort((a, b) => a.frame - b.frame), gain });
  }
  return eligible;
}

// Retain only this review's eligible votes. A correction needs independent
// image evidence from a second search, then the ordinary stitch and replay.
export function measuredGaps(files: Files, frames: number) {
  const { fps, first } = json(files, 'crop');
  const { order, scramble } = json(files, 'input');
  const { puzzle, turns } = searchGeometry(order);
  const initial = playTurns(puzzle, puzzle.parse(scramble)),
    goal = puzzle.solved,
    m = goal.length;
  const eligible: Candidate[] = [];
  let complete = false;
  return {
    needsConfirmation: () => !!eligible.length && !complete,
    destroy: () => {
      eligible.length = 0;
    },
    async consider(name: string, sample: (frames: number) => Promise<Files[] | undefined>) {
      if (complete) return false;
      const info = json(files, name + '/joined'),
        error = info.join.differences;
      if (
        info.forwardDir !== name ||
        info.reverseDir !== name ||
        info.order !== order ||
        error <= 0 ||
        error > 2 * order ** 2
      )
        return false;
      const meet = info.join.frame - first,
        dwell = Math.max(2, round(0.03 * fps));
      const rows = labels.map((tag) =>
        text(files, name + '/' + tag + '.path')
          .trim()
          .split('\n')
          .map((line) => line.trim().split(/\s+/)),
      );
      const events: Event[] = [];
      let prev = Number(rows[0][0][0]);
      function add(frame: number, token: string, side: number) {
        if (frame - prev >= 2 * dwell) {
          const mid = Math.floor((frame + prev) / 2);
          events.push({ frame: mid, token: '-', side: Number(mid > meet), span: [prev + dwell, frame - dwell] });
        }
        events.push({ frame, token, side, span: [frame, frame] });
        prev = frame;
      }
      for (const row of rows[0]) if (row[1] !== '-' && +row[0] <= meet) add(+row[0], row[1], 0);
      for (const token of info.join.rotation.replaceAll("2'", '2').split(/\s+/).filter(Boolean)) add(meet, token, 2);
      for (const row of rows[1].toReversed())
        if (row[1] !== '-' && +row[0] >= meet) add(+row[0], flip(turns.get(row[1])!), 1);
      const options = propose(initial, goal, turns, events, fps, error);
      if (!options.length) return false;
      const sides = await sample(frames);
      if (!sides) return false;
      const votes = labels.map((tag, i) => {
        const data = bytes(sides[i], name + '/' + tag + '.votes');
        assert(data.byteLength === frames * m * 6 * 4);
        return new Float32Array(data.buffer, data.byteOffset, frames * m * 6);
      });
      const trial = { version: name, rows, votes, previous: error, window: bytes(files, name + '/window.json') };
      eligible.push(...evaluate(trial, options, meet, turns, m));
      const matches = eligible.filter((a) => eligible.some((b) => agrees(a, b, fps))).sort((a, b) => b.gain - a.gain);
      if (!matches.length) return false;
      complete = true;
      const { trial: best, moves, gain } = matches[0];
      if (
        matches.some((c) =>
          c.trial !== best
            ? !agrees(c, matches[0], fps)
            : c.moves.length !== moves.length ||
              c.moves.some((v, i) => Math.abs(v.frame - moves[i].frame) > fps * 0.16),
        )
      )
        return false;
      files.set('gap/window.json', best.window);
      for (const [side, tag] of labels.entries()) {
        let state = side ? goal : initial,
          modified = false;
        const path = best.rows[side].map((old) => {
          const row = old.slice(),
            t = +row[0],
            edit = moves.find((e) => e.side === side && e.frame === t);
          if (edit) {
            assert(row[1] === '-');
            row[1] = edit.raw;
            row[2] = '0';
            modified = true;
          }
          if (row[1] !== '-') state = applyTurn(state, turns.get(row[1])!);
          if (modified && row[20] !== state.join('')) {
            if (!edit) {
              const field = best.votes[side];
              let mass = 0;
              for (let i = t * m * 6; i < (t + 1) * m * 6; i++)
                mass += field[i] / (i % 6 === 1 || i % 6 === 4 ? 1.13 : 1);
              row[2] = (support(field, m, t, state) / Math.max(1e-6, mass)).toFixed(6);
            }
            row[20] = state.join('');
          }
          return row.join(' ');
        });
        write(files, 'gap/' + tag + '.path', path.join('\n') + '\n');
      }
      write(
        files,
        'gap/inferred.json',
        JSON.stringify({
          source: best.version,
          support: matches.map((c) => c.trial.version),
          actions: moves,
          gain,
          previous: best.previous,
        }),
      );
      return true;
    },
  };
}
