import type { VideoRunGap } from '@cuberoot/shared/recon-video-run';
import { cubeGeometry, rigidOrientations } from './multi/cube-geometry';
import { applyTurn, playTurns, type Turn } from './multi/geometry';
import { referenceSource, type FourFailureTrack, type MultiResult } from './multi/types';
import { fourWideToken } from './score-four-replay';

// A 7x7 has 294 facelets. Numbered slots must remain distinct after 255.
// Colour boards in the reader can still use one byte per colour.
function permuteSlots(ids: Uint16Array, move: Turn) {
  const out = new Uint16Array(ids.length);
  for (let i=0; i<ids.length; i++) out[move.to[i]] = ids[i];
  return out;
}

function referencePositions(order: number, scramble: string, reference: string) {
  const cube = cubeGeometry(order);
  const grips = rigidOrientations(cube);
  const turns = new Map(cube.turns.map(t => [t.token, t]));
  const grip = (a: Uint8Array | Uint16Array, b: Uint8Array | Uint16Array) => grips.find(g => a.every((v, i) => v === b[g.to[i]]));
  const opening = playTurns(cube, cube.parse(scramble));
  let paint = opening;
  const identity = Uint16Array.from(cube.solved.keys());
  let ids: Uint16Array = identity;
  const states: Uint16Array[] = [];
  const moves: string[] = [];
  for (const word of reference.split(/\s+/).filter(Boolean)) {
    const token = fourWideToken(word);
    const turn = turns.get(cube.parse(token)[0])!;
    if (!turn.rotation) {
      states.push(ids);
      moves.push(token);
    }
    paint = applyTurn(paint, turn);
    ids = permuteSlots(ids, turn);
  }
  const total = moves.length;
  if (!total || !grip(cube.solved, paint)) return;
  states.push(ids);

  return { cube, turns, grip, opening, paint, identity, states, moves, total };
}

/** A later agreement can survive a split half turn or reordered parallel
 * turns. It is a checkpoint, never a count of correctly recognised moves.
 * Use only for comparing a finished capture with an independent reference. */
export function lastCubeCheckpoint(order: number, scramble: string, reference: string) {
  const ref = referencePositions(order, scramble, reference);
  if (!ref) return;
  const { cube, turns, grip, opening, identity, states, moves, total } = ref;
  return (track: FourFailureTrack) => {
    const g = grip(opening, Uint8Array.from(track.initial, Number));
    if (!g || track.reverse) return;
    let held = permuteSlots(identity, g);
    let step = 0, frame = track.frame;
    let next: { frame: number; after: Uint16Array } | undefined;
    for (const [at, word] of track.moves) {
      const turn = turns.get(cube.parse(word)[0])!;
      held = permuteSlots(held, turn);
      if (turn.rotation) continue;
      const hit = states.findIndex((s, i) => i > step && grip(s, held));
      if (hit < 0) {
        next ??= { frame: at, after: held };
      } else {
        frame = at;
        step = hit;
        next = undefined;
      }
    }
    if (!next || step >= total) return;
    const after = next.after;
    const move = cube.turns.find(t => !t.rotation && !t.setupOnly &&
      grip(permuteSlots(states[step], t), after));
    const expected = moves[step];
    const camera = move && grip(permuteSlots(states[step], move), after);
    // Use exactly the same camera for the two completed moves. No case
    // information is exposed to the search or to its success decision.
    const colors = (slots: Uint16Array) => Array.from(slots, i => opening[i]).join('');
    const referenceState = camera && colors(permuteSlots(permuteSlots(states[step],
      turns.get(cube.parse(expected)[0])!), camera));
    return { frame, step: step + 1, nextFrame: next.frame, candidate: move?.token, expected,
      detectedState: colors(after), referenceState };
  };
}

export function compareFourFailure(play: MultiResult, reference: string): VideoRunGap | undefined {
  return play.event === '444' ? compareCubeFailure(play, reference) : undefined;
}

/** Compare after capture. A gesture may split into several observations or
 * backtrack. Every reference endpoint must still occur in order on one track.
 * Never fill a gap with reference moves or combine evidence into a solution. */
export function compareCubeFailure(play: MultiResult, reference: string, includeOpening = false): VideoRunGap | undefined {
  const tracks = play.failure?.tracks;
  const times = play.frameTimes;
  if (play.status !== 'failed' || !['444','555','666','777'].includes(play.event) || play.puzzle !== play.event || !play.scramble.trim() ||
    referenceSource(play) || play.savedReview || !tracks?.length || !times || times.length !== play.frames) return;
  const ref = referencePositions(Number(play.event[0]), play.scramble, reference);
  if (!ref) return;
  const { cube, turns, grip, opening, paint, identity, states, moves, total } = ref;
  function align(track: FourFailureTrack) {
    const { reverse, initial } = track;
    const g = grip(reverse ? paint : opening, Uint8Array.from(initial, Number));
    if (!g) return;
    const direction = reverse ? -1 : 1;
    let index = reverse ? total : 0;
    // Forward traces start before the reference's inspection rotations.
    let held = permuteSlots(reverse ? states[total] : identity, g);
    let frame = track.frame;
    let next: { frame: number; after: Uint16Array } | undefined;
    for (const [at, token] of track.moves) {
      const turn = turns.get(cube.parse(token)[0])!;
      held = permuteSlots(held, turn);
      if (turn.rotation) continue;
      if (grip(states[index + direction], held)) {
        index += direction;
        frame = at;
        next = undefined;
        if (!states[index + direction]) break;
      } else if (!next) {
        next = { frame: at, after: held };
      }
    }
    return { reverse, index, frame, next };
  }

  const aligned = tracks.map(align).filter(t => !!t);
  const forward = aligned.filter(t => !t.reverse);
  if (!forward.length) return;
  const prefix = Math.max(...forward.map(t => t.index));
  // A reverse observation links two endpoint states. Do not count the
  // assumed solved starting state when there is no confirmed transition.
  const tail = Math.min(total, ...aligned.filter(t => t.reverse).map(t => t.index));
  const suffixStates = tail < total ? total - tail + 1 : 0;
  if ((!prefix && !includeOpening) || prefix + suffixStates >= total) return;
  const best = forward.filter(t => t.index === prefix && t.next);
  if (!best.length) return;
  const frame = Math.min(...best.map(t => t.frame));
  const lastFrame = Math.max(...best.map(t => t.next!.frame));
  const time = times[frame], endTime = times[lastFrame];
  if (!Number.isFinite(time) || !Number.isFinite(endTime) || endTime <= time) return;
  const alternatives: VideoRunGap['alternatives'] = [];
  for (const track of best) {
    const next = track.next!;
    // Express competing motions in the same grip as the reference. A raw
    // B on a different camera axis can represent a completely different face.
    const move = cube.turns.find(turn => !turn.rotation && !turn.setupOnly &&
      grip(permuteSlots(states[prefix], turn), next.after));
    if (move && !alternatives.some(a => a.frame === next.frame && a.token === move.token))
      alternatives.push({ frame: next.frame, token: move.token });
  }
  alternatives.sort((a, b) => a.frame - b.frame);
  return { step: prefix + 1, total, expected: moves[prefix], frame, lastFrame, time, endTime, suffixStates, alternatives };
}
