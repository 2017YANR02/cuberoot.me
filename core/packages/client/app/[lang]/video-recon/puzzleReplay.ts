import { puzzleWireframe } from './drawPuzzleFrame';
import { reviewIndex } from '@/lib/video-recon/engine/frame-review';
import { camera, type Viewpoint } from '@/lib/video-recon/multi/camera-fit';
import { applyTurn, EMPTY, playTurns, type PuzzleGeometry, type Turn } from '@/lib/video-recon/multi/geometry';
import { puzzleGeometry } from '@/lib/video-recon/multi/puzzles';
import { isSq1SolvedPose, sq1GripAfter } from '@/lib/video-recon/multi/sq1-grip';
import { usesCubeReplay, type MultiResult } from '@/lib/video-recon/multi/types';

export interface Replay {
  puzzle: PuzzleGeometry;
  frames: { state: Uint8Array; start: number; end: number; turn: Turn; grip?: number }[];
  radius: number;
  views: (Viewpoint & { timestamp: number })[];
}

function solvedPose(puzzle: PuzzleGeometry, state: Uint8Array) {
  // A Square-1 flip changes which half of the middle layer occupies a slot.
  if (puzzle.id === 'sq1') return isSq1SolvedPose(puzzle, state);
  const faceColors = new Map<number, number>();
  for (let i = 0; i < state.length; i++) {
    const face = puzzle.solved[i];
    if ((face === EMPTY) !== (state[i] === EMPTY)) return false;
    if (faceColors.has(face) && faceColors.get(face) !== state[i]) return false;
    faceColors.set(face, state[i]);
  }
  return true;
}

// Use the detector's own layer axes and notation, including FTO, Square-1
// slots and non-WCA Megaminx face labels. Keep the user's orbit as an offset
// from the nearest fitted view, even when the source changes orientation.
export function prepareReplay(result: MultiResult): Replay | undefined {
  const segment = result.status === 'partial' ? result.segment : undefined;
  if (!result.moves.length || result.status === 'failed' || result.status === 'partial' && !segment) return;
  try {
    const model = puzzleGeometry(result.puzzle);
    // Fitting a known opening can identify a different reference orientation
    // for the sticker colours. Recolour this replay, never the cached model.
    const order = result.diagnostics?.paletteOrder;
    const puzzle = Array.isArray(order) && order.length === model.palette.length && model.palette.every((_, index) => order.includes(index))
      ? { ...model, palette: order.map(index => model.palette[index]) } : model;
    const turns = new Map(puzzle.turns.map(turn => [turn.token, turn]));
    const setup = [segment?.setup ?? result.scramble, result.initialGrip].filter(Boolean).join(' ');
    const opening = puzzle.parse(setup);
    let state = playTurns(puzzle, opening);
    let grip = puzzle.id === 'sq1' ? sq1GripAfter(opening) : undefined;
    // A complete cube path can span a brief obstruction. The notation
    // marks these moves for review. Check the full geometry before rendering.
    const reviewable = usesCubeReplay(result) && !segment &&
      (result.status === 'matched' || result.status === 'inferred');
    const frames: Replay['frames'] = [];
    for (const { token, start, end, uncertain } of result.moves) {
      // Keep one timestamp per action even for an equivalent wide/slice spelling.
      const canonical = reviewable && !turns.has(token) ? puzzle.parse(token) : [token];
      const turn = canonical.length === 1 ? turns.get(canonical[0]) : undefined;
      if ((uncertain && !reviewable) || !turn || !Number.isFinite(start) || !Number.isFinite(end) ||
        start < (frames.at(-1)?.start ?? 0) || end < start) return;
      if (segment && (start < segment.start - .001 || end > segment.end + .001)) return;
      frames.push({ state, start, end, turn, grip });
      state = applyTurn(state, turn);
      if (grip !== undefined) grip = sq1GripAfter([token], grip);
    }
    // Suppress misleading animation when notation and geometry disagree.
    if (segment?.kind !== 'prefix' && !solvedPose(puzzle, state)) return;
    const radius = Math.max(...puzzle.slots.flatMap(slot => slot.vertices.map(vertex => Math.hypot(...vertex))));
    const views = (result.diagnostics?.track ?? []).flatMap(({ time, pose, fit }) => {
      const [x, y, scale, yaw, pitch, roll, perspective] = pose;
      if (!(fit >= .32) || ![time, ...pose].every(Number.isFinite)) return [];
      return [{ timestamp: time, x, y, scale, yaw, pitch, roll, perspective }];
    });
    return { puzzle, frames, radius, views };
  } catch {
    // An unsupported rotation must not break the original video and log.
    return;
  }
}

export function turnAt({ frames }: Replay, time: number) {
  const frame = frames.findLast(row => row.start <= time) ?? frames[0];
  const progress = time < frame.start ? 0 : time >= frame.end ? 1 : (time - frame.start) / (frame.end - frame.start);
  return { frame, progress };
}

export function replayGrid(result: MultiResult, replay: Replay) {
  const data = result.diagnostics;
  if (!data || !replay.views.length) return;
  // Older four-local tracks already use the full image. The NxN reader
  // measures the moving square, indexed by source frames, not by valid poses.
  const crops = data.version === 'nxn-local-v1' ? data.followCrops : undefined;
  const times = crops && result.frameTimes?.map(timestamp => ({ timestamp }));
  return (time: number) => {
    if (result.segment && (time < result.segment.start || time > result.segment.end)) return;
    const view = replay.views[reviewIndex(replay.views, time)];
    if (!view || view.scale <= 0 || Math.abs(view.timestamp - time) > 1 / 30 + .001) return;
    const crop = times && crops?.[reviewIndex(times, view.timestamp)];
    if (crops && !crop) return;
    const width = data.width / (crop?.width ?? 1), height = data.height / (crop?.height ?? 1);
    if (!(width > 0 && height > 0 && Number.isFinite(width + height))) return;
    const pose = camera({ ...view, x: view.x + (crop?.x ?? 0) * width, y: view.y + (crop?.y ?? 0) * height });
    const { frame, progress } = turnAt(replay, view.timestamp);
    // The measured camera already contains whole-puzzle rotations.
    const polygons = puzzleWireframe(replay.puzzle, frame, pose, frame.turn.rotation ? 0 : progress);
    return { timestamp: view.timestamp, width, height, polygons };
  };
}
