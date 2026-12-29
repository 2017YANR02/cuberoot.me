import { invertMoveString, mergeAdjacentMoves, stm, toMoveStringStrict } from '@cuberoot/shared/alg-notation';
import { findCrossLineIndex, hasNormalizableCrossMove, normalizeLines, outerTurnSequence } from '@cuberoot/shared/recon-ground-truth';
import { getCube3 } from '@cuberoot/shared/recon/cube3';
import { SLICE_PAIRS } from '@cuberoot/shared/recon-slice';
import { equivalentClean333Scramble } from '@cuberoot/shared/timer';
import { conjugateCoreTrack, type CoreTrack } from '@cuberoot/shared/timer/reconstruct/core-track';
import { compactCubeRotations, conjugateSequence, facePermFor, type CubeFace } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { countHtm } from '@cuberoot/shared/timer/reconstruct/htm';
import { detectSolveMethod } from '@cuberoot/shared/timer/reconstruct/method-walk';
import { presentVideoCrossDown, buildReconText, formattedReconMoves, formatReconLine, prepareReconstruction, type ReconTextInput, type ReconTextLine, type ReconTextResult } from '@cuberoot/shared/timer/reconstruct/recon-text';
import { correctReconWithLibraries } from '@cuberoot/shared/timer/reconstruct/library-correction';
import { formulaOpeningGrips, videoFormulaLibraries } from './formula-grip';
import { findTokenPositions } from '../recon/text-tokens';
import type { KPuzzle } from 'cubing/kpuzzle';
export interface VideoNotationObservation {
  scramble: string;
  moves: {m: string; ts: number}[];
  /** Offset from the selected video's start to the first observed layer movement. */
  solveStartMs?: number;
  timeMs: number;
  frameMs: number;
  core: CoreTrack;
  estimatedGrip?: {rotation: string};
  opening?: unknown;
  uncertain: {startMs: number; endMs: number}[];
}
export interface VideoGrip {rotation: string; top: CubeFace; front: CubeFace}
type VideoReconText = ReconTextResult & { openingRotation: string; inspectionEndMs?: number; solveStartMs?: number };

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
  const origin = result.solveStartMs ?? 0;
  const tokens = findTokenPositions(result.text);
  const inspectionLength = findTokenPositions(result.inspection).length;
  const timeline = tokens.slice(0, inspectionLength).map(token => ({
    offset: token.end, startMs: 0, timestampMs: result.inspectionEndMs === undefined ? openingMs : origin + result.inspectionEndMs,
  }));
  let index = inspectionLength;
  for (const line of result.lines) {
    for (const [moveIndex, move] of formattedReconMoves(line).entries()) {
      const length = findTokenPositions(move).length;
      const range = line.moveRanges?.[moveIndex];
      if (range) {
        for (const token of tokens.slice(index, index + length)) {
          timeline.push({ offset: token.end, startMs: origin + range.ts, timestampMs: origin + range.endTs });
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
  if (index <= 0 || index === line.moves.length - 1 || line.moves.slice(index + 1).some(isRotation)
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
  const lastMatched = result.lines.map(line => !!line.libraryCorrection).lastIndexOf(true);
  const lines = result.lines.map((source, index) => {
    if (source.libraryCorrection) return source;
    const line = compactVideoSlices(source, rotationChanges);
    // Carrying z through a later library formula would rename its proven
    // gestures. Keep the measured frame up to the last matched stage.
    if (index < lastMatched) return line;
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
  // A named last slot can retain its measured gestures. Keep the match proof
  // and skip turn merging, but normalize its isolated yaw for display too.
  }).map(line => moveZblsYawToStart(line.libraryCorrection ? line : mergeVideoXTurns(line)));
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
  const lse = result.lines.find(line => line.key === 'lse');
  if (lse) return [movesFor(lse).filter(token => !/^[UMxyz](?:2'?|')?$/.test(token)).length];
  const lastLayer = result.lines
    .filter(line => line.key !== 'tail' && (line.kind === 'oll' || line.kind === 'pll'))
    .map(movesFor);
  const lastFormula = lastLayer.slice().reverse().find(moves => moves.some(move => !/^[Uxyz](?:2'?|')?$/.test(move)));
  if (!lastFormula) return;
  const pairs = result.lines.filter(line => line.kind === 'f2l').flatMap(movesFor);
  // A camera facing the solver can swap front and back. Opposite grips tie
  // on F+B, so prefer pairs inserted from the front without favoring a hand.
  return [frontBackTurns(lastFormula), frontBackTurns(lastLayer.flat()),
    frontBackTurns(pairs), pairs.filter(move => /^b/i.test(move)).length];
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
    { expandSlices: true });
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
function crossWideNotation(result: VideoReconText, observation: Pick<VideoNotationObservation, 'frameMs' | 'core' | 'opening' | 'uncertain'>, puzzle: KPuzzle) {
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

/** Raw playback must use the same face frame as the verified stage checkpoints. */
export function movesInVideoOpeningFrame(solveMoves: VideoNotationObservation['moves'], rotation: string) {
  const perm = facePermFor(invertMoveString(rotation));
  return rotation ? solveMoves.map(move => {
    const m = conjugateVideoMove(move.m, perm);
    if (!m) throw new Error(`Cannot reorient observed move: ${move.m}`);
    return { ...move, m };
  }) : solveMoves;
}

export async function formatObservedSolve(grips: readonly VideoGrip[], observation: VideoNotationObservation, selectedGrip: string | undefined, language: 'zh' | 'en', inferredScramble = false, onReplay?: (solved: boolean) => void, onTextRetry?: () => void) {
  const puzzle = await getCube3();
  const opening = inferredScramble ? videoOpeningFrame(observation.scramble) : { scramble: observation.scramble, rotation: '' };
  const { scramble, rotation } = opening;
  const inverse = invertMoveString(rotation);
  const perm = facePermFor(inverse);
  const origin = observation.solveStartMs ?? 0;
  const solveMoves = observation.moves.map(({m, ts}) => ({m, ts: ts - origin}));
  const solveCore = { ...observation.core, events: observation.core.events.map(event => ({
    ...event, tMs: event.tMs - origin,
    startMs: event.startMs === undefined ? undefined : event.startMs - origin,
    notationMs: event.notationMs === undefined ? undefined : event.notationMs - origin,
    sliceStartMs: event.sliceStartMs === undefined ? undefined : event.sliceStartMs - origin,
  })) };
  const uncertain = observation.uncertain.map(gap => ({ startMs: gap.startMs - origin, endMs: gap.endMs - origin }));
  const moves = movesInVideoOpeningFrame(solveMoves, rotation);
  const core = rotation ? conjugateCoreTrack(solveCore, perm) : solveCore;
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
  onReplay?.(solved);
  const method = detectSolveMethod(scramble, moves, timeMs, undefined, { allowPartial: !solved });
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
      if (!expected || !grips.some(({rotation}) => expected.applyAlg(rotation).isIdentical(written))) return false;
    }
    return result.lines.at(-1)?.toIdx === checkpoints.length - 1;
  };

  async function formatStages() {
    const prepare = (rotation: string | undefined, stages?: ReconTextInput) => prepareReconstruction(
      { scramble, moves, timeMs }, method, language, undefined, { grip: rotation, core }, stages,
    ).text;
    const text = prepare(grip ?? inOpeningFrame(observation.estimatedGrip?.rotation));
    if (!text || !checkpoints.length) return undefined;

    const report = (observed: ReconTextResult) => {
      const result = compactVideoInspection(rewriteVideoNotation(observed));
      const lines = result.lines.map(line => ({
        ...line,
        // A commit frame does not locate the onset of the gesture or split
        // waiting from execution. Only export a resolved stage duration.
        recognitionMs: null,
        executionMs: null,
        stepMs: line.stepMs !== null && line.stepMs >= Math.floor(frameMs) ? line.stepMs : null,
      }));
      return withVideoLines({ ...result, solveStartMs: origin }, lines);
    };
    const verifiedReport = (source: ReconTextResult) => {
      try {
        const candidate = report(source);
        return agrees(candidate) ? candidate : undefined;
      } catch { return undefined; }
    };
    const load = videoFormulaLibraries();
    const observed = await buildReconText(text);
    let bestSource = observed;
    const result = report(observed);
    let best = agrees(result) ? result : undefined;
    if (grip === undefined && solved) {
      const uncertainFromMs = Math.min(Infinity, ...uncertain.map(gap => gap.startMs),
        ...core.events.filter(e => e.token === '?').map(e => e.startMs ?? e.tMs));
      const matched = await formulaOpeningGrips(grips, observed, moves, uncertainFromMs, load);
      // Only one unambiguous formula match can bypass grip scoring.
      // Manual selections never enter this path.
      const preferred = matched?.length === 1 ? matched[0] : undefined;
      if (preferred !== undefined && (!best || compactCubeRotations(result.openingRotation) !== compactCubeRotations(preferred))) {
        const input = prepare(preferred, text);
        const source = input && await buildReconText(input).catch(() => undefined);
        if (source) {
          const anchored = verifiedReport(source);
          if (anchored) { best = anchored; bestSource = source; }
        }
      }
      if (preferred === undefined || !best) {
        let score = best && scoreOpeningGrip(best);
        // For Roux the two blocks determine the slice axis, even when the camera is tilted.
        // Other methods keep the estimated up face. Ties retain the earlier grip.
        if (!best || (score && score.some(Boolean))) {
          const faces = facePermFor(result.openingRotation);
          const alternates = method === 'roux' ? grips : grips.filter(candidate => faces[candidate.top] === 'U' && faces[candidate.front] !== 'F');
          for (const candidate of alternates) {
            const input = prepare(candidate.rotation, text);
            if (!input) continue;
            const source = await buildReconText(input).catch(() => undefined);
            if (!source) continue;
            const alternate = verifiedReport(source);
            if (!alternate) continue;
            const next = scoreOpeningGrip(alternate);
            if (!next) continue;
            const previous = score;
            const difference = previous ? next.findIndex((count, i) => count !== previous[i]) : -1;
            if (!previous || (difference >= 0 && next[difference] < previous[difference])) {
              best = alternate;
              bestSource = source;
              score = next;
              if (score.every(count => count === 0)) break;
            }
          }
        }
      }
    }
    let fallback = false;
    if (!best) {
      bestSource = await buildReconText({ ...text, core: { ...core, events: [] } });
      best = verifiedReport(bestSource);
      fallback = true;
    }
    if (best) {
      if (solved) {
        const corrected = await correctReconWithLibraries(bestSource, load).catch(() => bestSource);
        if (corrected !== bestSource) best = verifiedReport(corrected) ?? best;
      }
      const crossNotation = solved ? crossWideNotation(best, { ...observation, core, uncertain }, puzzle) : undefined;
      const present = (value: VideoReconText) => {
        if (!solved || grip !== undefined || method !== 'cfop') return value;
        const shown = presentVideoCrossDown(value);
        return shown !== value && agrees(shown) ? { ...value, ...shown } : value;
      };
      const presentedCross = crossNotation && { ...crossNotation, variants: crossNotation.variants.map(present) };
      return { result: presentedCross?.variants[presentedCross.preferred] ?? present(best), method, solved, fallback, crossNotation: presentedCross,
        cameraOpeningRotation: compactCubeRotations(`${inverse} ${best.openingRotation}`) };
    }
    throw new Error('Reconstruction notation does not reproduce the recognized states');
  }

  if (!onTextRetry || !solved || !moves.length) return formatStages();
  try {
    const formatted = await formatStages();
    if (formatted?.result.text) return formatted;
  } catch {
    // Keep the verified checkpoints and timed turns for a plain transcription.
  }
  onTextRetry();
  const line: ReconTextLine = {
    key: 'moves', kind: 'training', label: null, fromIdx: 0, toIdx: moves.length - 1,
    moves: moves.map(move => move.m),
    moveRanges: moves.map(({m, ts}, i) => ({token: m, ts, endTs: ts, startIdx: i, endIdx: i})),
    stepMs: null, executionMs: null, recognitionMs: null,
  };
  const turns = countHtm(moves);
  const seconds = timeMs / 1000;
  const plainText = formatReconLine(line);
  const result: VideoReconText = {
    scramble, inspection: '', openingRotation: '', lines: [line], text: plainText,
    turns, stm: stm(plainText), seconds, tps: seconds > 0 ? turns / seconds : null,
    rotations: [], blindPairs: 0, cameraNotation: true, solveStartMs: origin,
  };
  if (!agrees(result)) throw new Error('Recovered notation does not reproduce the verified moves');
  return { result, method, solved, fallback: true, crossNotation: undefined, cameraOpeningRotation: inverse };
}

export type MoveTimeline = ReturnType<typeof videoNotationTimeline>;
// Keep recorded frames outside the changed run. A replacement uses the recorded
// interval it replaces; newly inserted moves share the nearest recorded frame.
export function editTimeline(before: string, after: string, timeline: MoveTimeline): MoveTimeline {
  const old = findTokenPositions(before);
  const next = findTokenPositions(after);
  let prefix = 0;
  while (prefix < Math.min(old.length, next.length) && old[prefix].text === next[prefix].text) prefix++;
  let suffix = 0;
  while (suffix < Math.min(old.length, next.length) - prefix
    && old[old.length - suffix - 1].text === next[next.length - suffix - 1].text) suffix++;
  const times = new Map(timeline.map(move => [move.offset, move.timestampMs]));
  const removed = old.length - prefix - suffix;
  const added = next.length - prefix - suffix;
  return next.flatMap((token, i) => {
    let index = i;
    if (i >= next.length - suffix) index += old.length - next.length;
    else if (i >= prefix) index = removed
      ? prefix + Math.round((i - prefix) * (removed - 1) / Math.max(1, added - 1))
      : Math.max(0, prefix - 1);
    const timestampMs = times.get(old[index]?.end);
    return timestampMs === undefined ? [] : [{ offset: token.end, timestampMs }];
  });
}
