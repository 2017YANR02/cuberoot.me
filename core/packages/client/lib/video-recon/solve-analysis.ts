import { invertMoveString, mergeAdjacentMoves, toMoveStringStrict } from '@cuberoot/shared/alg-notation';
import { findCrossLineIndex, hasNormalizableCrossMove, normalizeLines, outerTurnSequence } from '@cuberoot/shared/recon-ground-truth';
import { getCube3 } from '@cuberoot/shared/recon/cube3';
import { SLICE_PAIRS } from '@cuberoot/shared/recon-slice';
import { CUBE_ORIENTATIONS, equivalentClean333Scramble, orientedFaceColors } from '@cuberoot/shared/timer';
import { conjugateCoreTrack, type CoreTrack } from '@cuberoot/shared/timer/reconstruct/core-track';
import { compactCubeRotations, conjugateSequence, facePermFor, type CubeFace } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { detectSolveMethod } from '@cuberoot/shared/timer/reconstruct/method-walk';
import { buildReconText, formattedReconMoves, formatReconLine, prepareReconstruction, type ReconTextLine, type ReconTextResult } from '@cuberoot/shared/timer/reconstruct/recon-text';
import type { RotationEvent } from '@cuberoot/shared/timer/reconstruct/rotation-detect';
import { findTokenPositions } from '@/lib/recon-alg-utils';
import { CUBE_COLOR_NAMES } from '@/lib/cube-colors';
import { centerColorsForScramble, type CubeColor } from './engine/cube-colors';
import { CAMERA_ORIENTATION, CUBE_GRIP_ROTATIONS, initialGripMoves, relativeCubeGrip } from './engine/cube-orientation';
import type { MoveStep } from './engine/move-search-types';
import type { MeasuredCubeFrame } from './engine/projected-cube';
import type { KPuzzle } from 'cubing/kpuzzle';

export const VIDEO_FACES: readonly CubeFace[] = ['U', 'R', 'F', 'D', 'L', 'B'];
const faceAtAxis = [['L', 'R'], ['F', 'B'], ['D', 'U']] as const;
const grips = CUBE_GRIP_ROTATIONS.map(rotation => {
  const perm = facePermFor(rotation);
  return { rotation, top: VIDEO_FACES.find(face => perm[face] === 'U')!,
    front: VIDEO_FACES.find(face => perm[face] === 'F')! };
});

export function playerGrip(top: CubeFace, front: CubeFace) {
  return grips.find(grip => grip.top === top && grip.front === front);
}

/** The picker uses standard colors. Convert them to the centers after this scramble. */
export function videoGripOptions(centers: ReadonlyMap<CubeFace, CubeColor>) {
  const faceByColor = new Map<string, CubeFace>(Array.from(centers, ([face, color]) => [color, face]));
  return CUBE_ORIENTATIONS.flatMap(({ value }) => {
    const colors = orientedFaceColors(value);
    const top = faceByColor.get(CUBE_COLOR_NAMES[colors.U].en);
    const front = faceByColor.get(CUBE_COLOR_NAMES[colors.F].en);
    const grip = top && front ? playerGrip(top, front) : undefined;
    return grip ? [{ value, grip }] : [];
  });
}

const timeMs = (seconds: number) => Math.round(seconds * 1000);
const GRIP_HOLD_MS = 70;
const GRIP_ERROR_DEGREES = 30;

/** Observation comes from admitted geometry. Interpolated playback samples
 * must never prove a grip change or the ordering of a turn. */
export function observeVideoSolve(scramble: string, steps: readonly MoveStep[], rows: readonly MeasuredCubeFrame[],
  fps: number, start: number, end: number, clockFps = fps) {
  const measuredTimes = new Map(rows.map(row => [row.frame, row.timestamp]));
  const movesAt = (frame: number) => timeMs(Math.max(0, (measuredTimes.get(frame) ?? frame / clockFps) - start));
  const commits = steps.filter(step => step.state_moves.length);
  const moves = commits.flatMap(step => step.state_moves.map(m => ({
    m: m.replaceAll('’', "'"),
    ts: movesAt(step.frame_index),
  })));
  const firstTurn = commits[0]?.frame_index ?? Infinity;
  const lastTurn = commits.at(-1)?.frame_index ?? -Infinity;
  const lastTurnTime = measuredTimes.get(lastTurn) ?? lastTurn / clockFps;
  const opening = rows.findLast(row => row.frame < firstTurn && row.timestamp <= start)
    ?? rows.find(row => row.frame < firstTurn);
  const estimatedGrip = opening
    ? grips.find(grip => grip.rotation === initialGripMoves([opening], CAMERA_ORIENTATION).join(' '))!
    : undefined;
  const centers = new Map(centerColorsForScramble(scramble).map(({ axis, side, color }) => [
    faceAtAxis[axis][side > 0 ? 1 : 0], color,
  ]));
  const events: RotationEvent[] = [];
  const uncertain: { startMs: number; endMs: number }[] = [];
  const gapMs = Math.max(120, 3000 / fps);
  let anchor = opening?.pose.rotation;
  let previous = opening;
  let movement: MeasuredCubeFrame[] = [];
  let candidate: { grip: ReturnType<typeof relativeCubeGrip>; first: MeasuredCubeFrame } | undefined;

  for (const row of opening ? rows.slice(rows.indexOf(opening) + 1) : []) {
    if (!anchor || !previous) break;
    // Later frames may confirm a turn seen before the final commit. Putting
    // the cube down after the solve must not add a rotation to the solution.
    if (row.timestamp > lastTurnTime + gapMs / 1000) break;
    if (timeMs(row.timestamp - previous.timestamp) > gapMs) {
      uncertain.push({ startMs: movesAt(previous.frame), endMs: movesAt(row.frame) });
      candidate = undefined;
      movement = [];
    }
    previous = row;
    const grip = relativeCubeGrip(anchor, row.pose.rotation);
    if (grip.degrees < GRIP_ERROR_DEGREES) {
      candidate = undefined;
      movement = [];
      continue;
    }
    movement.push(row);
    if (grip.errorDegrees > GRIP_ERROR_DEGREES || !grip.moves.length) {
      candidate = undefined;
      continue;
    }
    if (candidate?.grip.basis !== grip.basis) candidate = { grip, first: row };
    if (timeMs(row.timestamp - candidate.first.timestamp) < GRIP_HOLD_MS) continue;
    const settled = candidate.first;
    if (settled.frame > lastTurn) break;
    const tMs = movesAt(settled.frame);
    const startMs = movesAt(movement[0].frame);
    const layerMotion = movement.some(sample => sample.pose.axis === grip.axis
      && sample.pose.angles.some(angle => Math.abs(angle - 90 * Math.round(angle / 90)) >= 12));
    const overlapsTurn = commits.some(step => step.frame_index >= movement[0].frame && step.frame_index <= settled.frame);
    if (grip.moves.length > 1 || (overlapsTurn && !layerMotion)) uncertain.push({ startMs, endMs: tMs });
    for (const token of grip.moves) events.push({
      token, startMs, tMs, notationMs: tMs, angleRad: token.includes('2') ? Math.PI : Math.PI / 2,
      regripOnly: !layerMotion,
    });
    anchor = grip.target;
    candidate = undefined;
    movement = [];
  }
  const throughMs = moves.at(-1)?.ts ?? 0;
  if (opening && previous && throughMs - movesAt(previous.frame) > gapMs) {
    uncertain.push({ startMs: movesAt(previous.frame), endMs: throughMs });
  }
  if (movement.length && movement[0].frame <= lastTurn && previous) {
    uncertain.push({ startMs: movesAt(movement[0].frame), endMs: movesAt(previous.frame) });
  }
  const core: CoreTrack = { frame: 'scramble', layerMotionMeasured: true, events };
  return {
    scramble, moves, timeMs: timeMs(Math.max(0, end - start)), frameMs: 1000 / fps,
    core, centers, opening, estimatedGrip, uncertain,
  };
}

export type VideoSolveObservation = ReturnType<typeof observeVideoSolve>;

type VideoReconText = ReconTextResult & { openingRotation: string; inspectionEndMs?: number };

/** Separate the camera's opening orientation from the scramble used by the stage analyzer. */
export function videoOpeningFrame(recognized: string) {
  const { moves, rotation } = outerTurnSequence(recognized.trim().split(/\s+/));
  return { scramble: moves.join(' '), rotation: rotation.join(' ') };
}

/** A shorter setup is usable only if every opening sticker stays in place. */
export async function compactVideoScramble(scramble: string) {
  const compact = await equivalentClean333Scramble(scramble);
  const solved = (await getCube3()).defaultPattern();
  return compact.length < scramble.length && solved.applyAlg(compact).isIdentical(solved.applyAlg(scramble)) ? compact : scramble;
}

/** Keep the renderer's text offsets paired with recorded frames. A compact
 * gesture can contain multiple notation tokens that share one video frame. */
export function videoNotationRanges(result: VideoReconText, openingMs: number) {
  const tokens = findTokenPositions(result.text);
  const inspectionLength = findTokenPositions(result.inspection).length;
  const timeline = tokens.slice(0, inspectionLength).map(token => ({
    offset: token.end, startMs: 0, timestampMs: result.inspectionEndMs ?? openingMs,
  }));
  let index = inspectionLength;
  for (const line of result.lines) {
    for (const [moveIndex, move] of formattedReconMoves(line).entries()) {
      const length = findTokenPositions(move).length;
      const range = line.moveRanges?.[moveIndex];
      if (range) {
        for (const token of tokens.slice(index, index + length)) {
          timeline.push({ offset: token.end, startMs: range.ts, timestampMs: range.endTs });
        }
      }
      index += length;
    }
  }
  return timeline;
}

export function videoNotationTimeline(result: VideoReconText, openingMs: number) {
  return videoNotationRanges(result, openingMs).map(({ offset, timestampMs }) => ({ offset, timestampMs }));
}

const COMPOUND_SLICE_WINDOW_MS = 120;
const rotationKey = (timestampMs: number, token: string) => `${timestampMs}:${token}`;

/** The outer quarter from a face + slice gesture can be merged into the
 * neighboring face turn before the slice is recognized. Recover it from
 * the same-axis half turn and keep the combined gesture's video range. */
function compactVideoSlices(line: ReconTextLine, rotationChanges: Map<string, string | null>): ReconTextLine {
  const { moveRanges, wasteGroups } = line;
  if (!moveRanges) return line;
  const ranges: typeof moveRanges = [];
  const groups: NonNullable<typeof wasteGroups> = [];
  for (let i = 0; i < moveRanges.length; i++) {
    const window = moveRanges.slice(i, i + 3);
    const rotation = window.find(move => move.rotationMs !== undefined && /^z'?$/.test(move.token));
    const face = window.find(move => /^[UDFBLR]'?$/.test(move.token));
    const half = window.find(move => /^[UDFBLR]2'?$/.test(move.token));
    const ts = Math.min(...window.map(move => move.ts));
    const endTs = Math.max(...window.map(move => move.endTs));
    if (rotation?.rotationMs !== undefined && face && half && endTs - ts <= COMPOUND_SLICE_WINDOW_MS
      && !wasteGroups?.slice(i, i + 3).some(group => group != null)) {
      const inverse = rotation.token.endsWith("'") ? rotation.token[0] : `${rotation.token}'`;
      const pair = SLICE_PAIRS.find(({ rotation, a, b }) => rotation === inverse
        && ((a === face.token && b[0] === half.token[0]) || (b === face.token && a[0] === half.token[0])));
      if (pair) {
        const outer = pair.a === face.token ? pair.b : pair.a;
        ranges.push({ token: outer + pair.slice, ts, endTs,
          startIdx: Math.min(face.startIdx, half.startIdx), endIdx: Math.max(face.endIdx, half.endIdx) });
        rotationChanges.set(rotationKey(rotation.rotationMs, rotation.token), null);
        groups.push(null);
        i += 2;
        continue;
      }
    }
    ranges.push(moveRanges[i]);
    groups.push(wasteGroups?.[i] ?? null);
  }
  return ranges.length === moveRanges.length ? line
    : { ...line, moves: ranges.map(move => move.token), moveRanges: ranges, wasteGroups: groups };
}

/** A same-direction turn on either side of an x rotation can be written as
 * one half turn. Keep the rotation time and seek the half turn at its finish. */
function mergeVideoXTurns(line: ReconTextLine): ReconTextLine {
  if (!line.moveRanges || !line.moves.some(token => /^x(?:2'?|')?$/.test(token))) return line;
  const ranges = [...line.moveRanges];
  const groups = line.wasteGroups && [...line.wasteGroups];
  let algorithmGroups = line.algorithmGroups;
  for (let i = 0; i + 2 < ranges.length; i++) {
    const [first, rotation, last] = ranges.slice(i, i + 3);
    if (!/^x(?:2'?|')?$/.test(rotation.token) || !/^[RL]'?$/.test(first.token) || first.token !== last.token) continue;
    if (groups?.[i] !== groups?.[i + 1] || groups?.[i] !== groups?.[i + 2]) continue;
    if (algorithmGroups?.some(({ from, to }) => (from > i && from <= i + 2) || (to > i && to <= i + 2))) continue;
    ranges.splice(i, 3,
      { ...rotation, startIdx: first.startIdx, endIdx: first.startIdx - 1 },
      { ...first, token: mergeAdjacentMoves(`${first.token} ${last.token}`), endTs: last.endTs, endIdx: last.endIdx },
    );
    groups?.splice(i + 2, 1);
    algorithmGroups = algorithmGroups?.map(({ from, to }) => ({
      from: from > i + 2 ? from - 1 : from,
      to: to > i + 2 ? to - 1 : to,
    }));
    i++;
  }
  return ranges.length === line.moveRanges.length ? line
    : { ...line, moves: ranges.map(range => range.token), moveRanges: ranges, wasteGroups: groups, algorithmGroups };
}

const Z_FRAMES = ['', 'z', 'z2', "z'"].map(facePermFor);

function conjugateVideoMove(token: string, frame: ReturnType<typeof facePermFor>) {
  const spaced = toMoveStringStrict(token).replace(/\b([rludfb])/g, face => `${face.toUpperCase()}w`);
  return conjugateSequence(spaced, frame)?.replaceAll(' ', '') ?? null;
}

/** Put one internal yaw before a ZBLS formula by renaming only its prefix. */
function moveZblsYawToStart(line: ReconTextLine): ReconTextLine {
  if (!/\bZBLS\b/.test(line.label ?? '') || !line.moveRanges || line.algorithmGroups?.length) return line;
  const isRotation = (move: string) => /^[xyz](?:2'?|')?$/.test(move);
  const index = line.moves.findIndex(isRotation);
  if (index <= 0 || index === line.moves.length - 1 || line.moves.findLastIndex(isRotation) !== index
    || !line.moves[index].startsWith('y') || line.wasteGroups?.[index] != null) return line;

  const frame = facePermFor(line.moves[index]);
  const prefix = line.moves.slice(0, index).map(token => conjugateVideoMove(token, frame));
  if (prefix.some(token => token === null)) return line;
  const first = line.moveRanges[0];
  const rotation = { ...line.moveRanges[index], ts: first.ts, endTs: first.ts,
    startIdx: first.startIdx, endIdx: first.startIdx - 1 };
  const ranges = [rotation, ...prefix.map((token, i) => ({ ...line.moveRanges![i], token: token! })),
    ...line.moveRanges.slice(index + 1)];
  const groups = line.wasteGroups;
  return { ...line, moves: ranges.map(({ token }) => token), moveRanges: ranges,
    wasteGroups: groups && [null, ...groups.slice(0, index), ...groups.slice(index + 1)] };
}

/** A rotation moved ahead of a half turn can join the inspection notation.
 * The camera and grip picker still refer to the original opening frame. */
function compactVideoInspection(result: ReconTextResult): VideoReconText {
  const { inspection: openingRotation, lines } = result;
  const original = { ...result, openingRotation };
  const first = lines[0];
  if (!openingRotation || !first?.moveRanges) return original;

  const firstTurn = first.moves.findIndex((token, i) => !/^[xyz](?:2'?|')?$/.test(token) || first.wasteGroups?.[i] != null);
  if (firstTurn <= 0) return original;
  const prefix = [...openingRotation.split(' '), ...first.moves.slice(0, firstTurn)];
  const inspection = compactCubeRotations(prefix.join(' '));
  if (inspection && inspection.split(' ').length >= prefix.length) return original;

  const absorbed = new Set(first.moveRanges.slice(0, firstTurn).flatMap(({ rotationMs, token }) =>
    rotationMs === undefined ? [] : [rotationKey(rotationMs, token)]));
  return {
    ...original, inspection, inspectionEndMs: first.moveRanges[firstTurn - 1].endTs,
    rotations: result.rotations.filter(({ tMs, token }) => !absorbed.has(rotationKey(tMs, token))),
    lines: [{ ...first, moves: first.moves.slice(firstTurn), moveRanges: first.moveRanges.slice(firstTurn),
      wasteGroups: first.wasteGroups?.slice(firstTurn),
      algorithmGroups: first.algorithmGroups?.filter(({ to }) => to > firstTurn)
        .map(({ from, to }) => ({ from: Math.max(0, from - firstTurn), to: to - firstTurn })),
    }, ...lines.slice(1)],
  };
}

/** Absorb z into local gestures first. Carry any remaining z through the
 * rest of the solve as a change of frame for face, slice and rotation names. */
function rewriteVideoNotation(result: ReconTextResult) {
  const rotationChanges = new Map<string, string | null>();
  let inverseZ = 0;
  const lines = result.lines.map(source => {
    const line = compactVideoSlices(source, rotationChanges);
    if (!inverseZ && !line.moves.some(token => token.startsWith('z'))) return line;
    const entries = line.moves.flatMap((token, index) => {
      const range = line.moveRanges?.[index];
      if (/^z(?:2'?|')?$/.test(token)) {
        inverseZ = (inverseZ + (token.includes('2') ? 2 : token.endsWith("'") ? 1 : 3)) % 4;
        if (range?.rotationMs !== undefined) rotationChanges.set(rotationKey(range.rotationMs, token), null);
        return [];
      }
      if (!inverseZ) return [{ token, index }];
      const move = conjugateVideoMove(token, Z_FRAMES[inverseZ]);
      if (move === null) throw new Error(`Cannot reorient video reconstruction move: ${token}`);
      if (range?.rotationMs !== undefined) rotationChanges.set(rotationKey(range.rotationMs, token), move);
      return [{ token: move, index }];
    });
    return { ...line, moves: entries.map(entry => entry.token),
      moveRanges: line.moveRanges && entries.map(({ token, index }) => ({ ...line.moveRanges![index], token })),
      wasteGroups: line.wasteGroups && entries.map(({ index }) => line.wasteGroups![index]),
    };
  }).map(mergeVideoXTurns).map(moveZblsYawToStart);
  const rotations = result.rotations.flatMap(rotation => {
    const token = rotationChanges.get(rotationKey(rotation.tMs, rotation.token));
    return token === null ? [] : [{ ...rotation, token: token ?? rotation.token }];
  });
  return { ...result, lines, rotations };
}

function frontBackTurns(moves: readonly string[]) {
  return moves.filter(move => /^[fb]/i.test(move)).length;
}

function scoreOpeningGrip(result: ReconTextResult) {
  const movesFor = (line: ReconTextLine) => toMoveStringStrict(line.moves.join(' ')).split(' ').filter(Boolean);
  const lastLayer = result.lines
    .filter(line => line.key !== 'tail' && (line.kind === 'oll' || line.kind === 'pll'))
    .map(movesFor);
  const lastFormula = lastLayer.findLast(moves => moves.some(move => !/^[Uxyz](?:2'?|')?$/.test(move)));
  if (!lastFormula) return;
  return [frontBackTurns(lastFormula), frontBackTurns(lastLayer.flat()),
    frontBackTurns(result.lines.filter(line => line.kind === 'f2l').flatMap(movesFor))];
}

function withVideoLines(result: VideoReconText, lines: ReconTextLine[]): VideoReconText {
  return { ...result, lines, text: [
    ...(result.inspection ? [`${result.inspection} // insp`] : []),
    ...lines.map(formatReconLine),
  ].join('\n') };
}

/** One group per observed gesture keeps split slices on the same video frame. */
export function singleLayerCross(result: VideoReconText) {
  const line = result.lines[0];
  if (!line || findCrossLineIndex(formatReconLine(line)) < 0 || !hasNormalizableCrossMove(result.text)) return;
  const { prefix, perLine } = normalizeLines([result.inspection.split(/\s+/).filter(Boolean), ...line.moves.map(move => [move])],
    { expandSlices: true, preserveHalfTurnPrime: true });
  const inspection = [...prefix, ...perLine[0]].join(' ');
  const turns = perLine.slice(1).flatMap((moves, index) => moves.map(token => ({ token, index })));
  const ranges = line.moveRanges;
  const cross = { ...line, moves: turns.map(turn => turn.token), wasteGroups: undefined, algorithmGroups: undefined,
    moveRanges: ranges && turns.map(({ token, index }) => ({ ...ranges[index], token })) };
  return { result: withVideoLines({ ...result, inspection }, [cross, ...result.lines.slice(1)]),
    sourceIndices: turns.map(turn => turn.index) };
}

/** Move the wide notation within one cross stage, retaining the recorded
 * turn order and the full state, including orientation, at the stage cut. */
function crossWideNotation(result: VideoReconText, observation: Pick<VideoSolveObservation, 'frameMs' | 'core' | 'opening' | 'uncertain'>, puzzle: KPuzzle) {
  const lineIndex = result.lines.findIndex(line => findCrossLineIndex(formatReconLine(line)) >= 0);
  const line = result.lines[lineIndex];
  const ranges = line?.moveRanges;
  if (!line || !ranges || ranges.length !== line.moves.length || line.libraryCorrection || line.algorithmGroups?.length) return;
  const { moves } = line;
  const wideAt = moves.findIndex(token => /^(?:[rl]|[RL]w)'?$/.test(token));
  const ordinary = /^[UDFBLR](?:2'?|')?$/;
  if (wideAt < Math.max(2, moves.length - 2) || moves.some((token, i) => i !== wideAt && !ordinary.test(token))) return;

  const wide = moves[wideAt];
  const { moves: [outer], rotation: [turn] } = outerTurnSequence([wide]);
  const frame = facePermFor(turn);
  const variants = [result];
  const supported: number[] = [];
  let originalSupported = false;
  const tolerance = Math.min(80, 2 * observation.frameMs);
  const physicalFrame = facePermFor(result.openingRotation);
  for (let i = 0; i + 1 < wideAt; i++) {
    if (moves[i] !== outer || line.wasteGroups?.slice(i, wideAt + 1).some(group => group != null)) continue;
    const from = ranges[i].ts;
    const through = ranges[wideAt].endTs;
    const events = observation.core.events.filter(event => event.tMs >= from - tolerance && (event.startMs ?? event.tMs) <= through + tolerance);
    if (events.some(event => event.regripOnly && event.tMs > ranges[i].endTs && event.tMs < ranges[wideAt].ts)) continue;

    const middle = conjugateSequence(moves.slice(i + 1, wideAt).join(' '), frame);
    if (!middle) continue;
    const rewritten = [wide, ...middle.split(' '), outer];
    let original = puzzle.identityTransformation();
    let alternative = original;
    const matches = rewritten.every((move, index) => {
      original = original.applyMove(moves[i + index]);
      alternative = alternative.applyMove(move);
      return alternative.isIdentical(index === rewritten.length - 1 ? original : original.applyMove(turn));
    });
    if (!matches) continue;

    const tokens = [...moves.slice(0, i), ...rewritten, ...moves.slice(wideAt + 1)];
    const lines = [...result.lines];
    lines[lineIndex] = { ...line, moves: tokens, moveRanges: ranges.map((range, j) => ({ ...range, token: tokens[j] })) };
    const variantIndex = variants.push(withVideoLines(result, lines)) - 1;

    // Use a clear layer-coupled turn to choose among competing spellings.
    const event = events[0];
    if (observation.opening && lineIndex === 0 && result.inspection === result.openingRotation && events.length === 1
      && event.regripOnly === false && Math.abs(event.angleRad - Math.PI / 2) < 1e-3
      && conjugateVideoMove(event.token, physicalFrame) === turn
      && !observation.uncertain.some(gap => gap.startMs <= through && gap.endMs >= from)) {
      const nearEarlyTurn = Math.abs(event.tMs - ranges[i].endTs) <= tolerance;
      const nearLateTurn = Math.abs(event.tMs - through) <= tolerance;
      if (nearEarlyTurn && !nearLateTurn) supported.push(variantIndex);
      if (nearLateTurn && !nearEarlyTurn) originalSupported = true;
    }
  }
  if (variants.length <= 1) return;
  const simpler = variants.length === 2 && frontBackTurns(variants[1].lines[lineIndex].moves) < frontBackTurns(moves);
  // A unique, simpler equivalent is the written solution. The original
  // remains available when reviewing the recorded grip and layer motion.
  const preferred = simpler ? 1 : !originalSupported && supported.length === 1 ? supported[0] : 0;
  return { variants, preferred, lineIndex };
}

export async function analyzeVideoSolve(observation: VideoSolveObservation, selectedGrip: string | undefined, language: 'zh' | 'en', inferredScramble = false) {
  const puzzle = await getCube3();
  const opening = inferredScramble ? videoOpeningFrame(observation.scramble) : { scramble: observation.scramble, rotation: '' };
  const { scramble, rotation } = opening;
  const inverse = invertMoveString(rotation);
  const perm = facePermFor(inverse);
  const moves = rotation ? observation.moves.map(move => {
    const m = conjugateVideoMove(move.m, perm);
    if (!m) throw new Error(`Cannot reorient observed move: ${move.m}`);
    return { ...move, m };
  }) : observation.moves;
  const core = rotation ? conjugateCoreTrack(observation.core, perm) : observation.core;
  const { timeMs, frameMs } = observation;
  const inOpeningFrame = (grip: string | undefined) => grip === undefined || !rotation
    ? grip : compactCubeRotations(`${rotation} ${grip}`);
  const grip = inOpeningFrame(selectedGrip);
  let raw = puzzle.defaultPattern().applyAlg(scramble);
  if (inferredScramble && !raw.applyAlg(rotation).isIdentical(puzzle.defaultPattern().applyAlg(observation.scramble))) {
    throw new Error('Normalized video scramble does not reproduce the opening');
  }
  const checkpoints = moves.map(({ m }) => (raw = raw.applyMove(m)));
  const solved = raw.experimentalIsSolved({ ignorePuzzleOrientation: true, ignoreCenterOrientation: true });
  const method = detectSolveMethod(scramble, moves, timeMs, undefined, { allowPartial: !solved });
  const prepare = (rotation: string | undefined) => prepareReconstruction(
    { scramble, moves, timeMs }, method, language, undefined, { grip: rotation, core },
  ).text;
  const text = prepare(grip ?? inOpeningFrame(observation.estimatedGrip?.rotation));
  if (!text || !checkpoints.length) return undefined;

  // Match whole cubie states modulo orientation at every published cut, not
  // just the solved endpoint. A timing or direction error can affect one line
  // even when subsequent turns happen to bring the solve back on track.
  const agrees = (result: ReconTextResult) => {
    let written = puzzle.defaultPattern().applyAlg(scramble).applyAlg(result.inspection);
    for (const line of result.lines) {
      try {
        written = written.applyAlg(toMoveStringStrict(formatReconLine(line)));
      } catch {
        return false;
      }
      const expected = checkpoints[line.toIdx];
      if (!expected || !CUBE_GRIP_ROTATIONS.some(rotation => expected.applyAlg(rotation).isIdentical(written))) return false;
    }
    return result.lines.at(-1)?.toIdx === checkpoints.length - 1;
  };

  const report = async (input: typeof text) => {
    const result = compactVideoInspection(rewriteVideoNotation(await buildReconText(input)));
    const lines = result.lines.map(line => ({
      ...line,
      // A commit frame does not locate the onset of the gesture or split
      // waiting from execution. Only export a resolved stage duration.
      recognitionMs: null,
      executionMs: null,
      stepMs: line.stepMs !== null && line.stepMs >= Math.floor(frameMs) ? line.stepMs : null,
    }));
    return withVideoLines(result, lines);
  };
  const result = await report(text);
  let best = agrees(result) ? result : undefined;
  if (grip === undefined && solved) {
    let score = best && scoreOpeningGrip(best);
    // The starting up face stays fixed. Keep the camera estimate on a tie.
    if (!best || (score && score.some(Boolean))) {
      const faces = facePermFor(result.openingRotation);
      const alternates = grips.filter(candidate => faces[candidate.top] === 'U' && faces[candidate.front] !== 'F');
      for (const candidate of alternates) {
        const input = prepare(candidate.rotation);
        if (!input) continue;
        const alternate = await report(input).catch(() => undefined);
        if (!alternate || !agrees(alternate)) continue;
        const next = scoreOpeningGrip(alternate);
        if (!next) continue;
        const previous = score;
        const difference = previous ? next.findIndex((count, i) => count !== previous[i]) : -1;
        if (!previous || (difference >= 0 && next[difference] < previous[difference])) {
          best = alternate;
          score = next;
          if (score.every(count => count === 0)) break;
        }
      }
    }
  }
  if (best) {
    const crossNotation = solved ? crossWideNotation(best, { ...observation, core }, puzzle) : undefined;
    return { result: crossNotation?.variants[crossNotation.preferred] ?? best, method, solved, fallback: false, crossNotation,
      cameraOpeningRotation: compactCubeRotations(`${inverse} ${best.openingRotation}`) };
  }
  const fixed = await report({ ...text, core: { ...core, events: [] } });
  if (agrees(fixed)) return { result: fixed, method, solved, fallback: true,
    cameraOpeningRotation: compactCubeRotations(`${inverse} ${fixed.openingRotation}`) };
  throw new Error('Reconstruction notation does not reproduce the recognized states');
}
