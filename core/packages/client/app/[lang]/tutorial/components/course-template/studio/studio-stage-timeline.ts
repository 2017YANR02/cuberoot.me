import { algOf, calloutReadingMs, centerSwapMs, lessonTimeline, stageTitleMs, tutorialTurnMs, type CueAnchor, type CueTiming, type LessonTimelineItem, type Phase, type Text } from '../lesson';

export type OpeningPause = { kind: 'opening-pause'; sceneId: string; durationMs: number; fixedMs: number; readings: number };
export type StageTimelineItem = LessonTimelineItem | OpeningPause | { kind: 'checkpoint'; label: Text };
export type StagePosition = { sceneId: string; step: number };
export type CueRange = { start: number; end: number };
export type StageSegment = Omit<CueAnchor, 'fraction'> & { localStep: number; start: number; end: number };

const t = (zh: string, en: string): Text => ({ zh, en });

// Preview timings use the whole section's clock. A cue starting exactly at
// the end of this playback belongs to the next player, even on the last frame.
export function playbackCues<T extends CueRange>(cues: readonly T[], segments: Iterable<StageSegment>) {
  let start = Infinity;
  let end = -Infinity;
  for (const segment of segments) {
    start = Math.min(start, segment.start);
    end = Math.max(end, segment.end);
  }
  return cues.filter(cue => cue.start < end && cue.end > start);
}

export function packCueRows(ranges: readonly { key: string; start: number; end: number }[]) {
  const rowEnds: number[] = [];
  const rowsByKey = new Map<string, number>();
  for (const { key, start, end } of [...ranges].sort((a, b) => a.start - b.start || b.end - a.end)) {
    const available = rowEnds.findIndex(rowEnd => rowEnd <= start);
    const row = available < 0 ? rowEnds.length : available;
    rowEnds[row] = end;
    rowsByKey.set(key, row + 1);
  }
  return { rowsByKey, rowCount: rowEnds.length };
}

export function stageRange(scenes: readonly Phase[], activeIndex: number) {
  const start = scenes.slice(0, activeIndex + 1).findLastIndex(scene => scene.stageTitle);
  const end = scenes.findIndex((scene, index) => index > activeIndex && scene.stageTitle);
  return { start: Math.max(0, start), end: end < 0 ? scenes.length : end };
}

function openingTiming(scene: Phase | undefined) {
  const titleMs = scene?.stageTitle && scene.stageTitle.showOnCube !== false ? stageTitleMs : 0;
  const staticCallout = Boolean(scene?.callout && !algOf(scene.moves).trim()
    && scene.beforeTurnCallouts === undefined && !(titleMs && scene.stageTitle?.colors));
  const count = scene?.openingCalloutMs === 0 ? 0 : (scene?.beforeTurnCallouts?.length
    ?? ((titleMs && scene?.stageTitle?.colors) || staticCallout ? 1 : 0)) || (scene?.openingCalloutMs ? 1 : 0);
  const swapMs = count && scene?.centerPreview ? centerSwapMs : 0;
  return { titleMs, count, swapMs, staticCallout, readingMs: scene?.openingCalloutMs ?? calloutReadingMs };
}

export function sceneCallouts(scene: Phase | undefined) {
  const { titleMs, count, swapMs, staticCallout, readingMs } = openingTiming(scene);
  const windowAt = (startMs: number) => ({ startMs, endMs: startMs + readingMs });
  return [
    ...(scene?.beforeTurnCallouts ?? []).map((cue, index) => ({
      key: String(index), cue, label: t(`开场气泡 ${index + 1}`, `Opening callout ${index + 1}`),
      opening: windowAt(titleMs + index * readingMs),
    })),
    ...(scene?.callout ? [{ key: 'move', cue: scene.callout, label: t('动作提示气泡', 'Move callout'),
      opening: staticCallout ? windowAt(titleMs) : undefined }] : []),
    ...(scene?.centerPreview?.result ? [{ key: 'result', cue: scene.centerPreview.result,
      label: t('切换后的气泡', 'Callout after the change'),
      opening: count ? windowAt(titleMs + count * readingMs + swapMs) : undefined }] : []),
  ];
}

export function buildStageTimeline<Scene extends Phase & { id: string }>(scenes: readonly Scene[]) {
  const items: StageTimelineItem[] = [];
  const positions: StagePosition[] = [];
  const segments: StageSegment[] = [];
  let precedingMoves = 0;
  let elapsed = 0;
  function segment(sceneId: string, kind: StageSegment['kind'], localStep: number, move: number, ms: number) {
    segments.push({ sceneId, kind, localStep, move, start: elapsed, end: elapsed + ms });
    elapsed += ms;
  }
  const spans = scenes.map((scene, index) => {
    const moves = algOf(scene.moves).trim().split(/\s+/).filter(Boolean);
    const timeline = lessonTimeline(moves, scene.observationPauses);
    const callouts = sceneCallouts(scene);
    const { titleMs, count, swapMs, readingMs } = openingTiming(scene);
    const hasViewChange = scene.inspection || scene.sceneRotBeforeTurn;
    if (index && (scene.setup !== undefined || hasViewChange || (!timeline.length && !count))) {
      const label = scene.setup !== undefined ? t('重设魔方状态', 'Reset cube state')
        : hasViewChange ? t('切换视角', 'Change view') : t('切换镜头', 'Change scene');
      items.push({ kind: 'checkpoint', label });
      positions.push({ sceneId: scene.id, step: 0 });
      segment(scene.id, 'scene', 0, 0, 0);
    }
    if (count) {
      const readings = count + (swapMs && scene.centerPreview?.result ? 1 : 0);
      const fixedMs = titleMs + swapMs;
      positions[items.length] ??= { sceneId: scene.id, step: 0 };
      items.push({ kind: 'opening-pause', sceneId: scene.id, readings, fixedMs, durationMs: fixedMs + readings * readingMs });
      positions.push({ sceneId: scene.id, step: 0 });
      segment(scene.id, 'opening', 0, 0, fixedMs + readings * readingMs);
    }
    const offset = items.length;
    // A shared boundary belongs to the preceding finish when reached by clicking its last move.
    positions[offset] ??= { sceneId: scene.id, step: 0 };
    timeline.forEach((item, index) => {
      if (item.kind === 'move') segment(scene.id, 'move', index, item.moveIndex, tutorialTurnMs);
      else segment(scene.id, 'pause', index, item.pause.beforeMove, item.pause.durationMs);
      items.push(item.kind === 'move' ? { ...item, moveIndex: precedingMoves + item.moveIndex }
        : { ...item, pause: { ...item.pause, beforeMove: precedingMoves + item.pause.beforeMove } });
      positions.push({ sceneId: scene.id, step: index + 1 });
    });
    precedingMoves += moves.length;
    return { scene, moves, items: timeline, callouts, offset };
  });
  return { items, positions, spans, segments, duration: elapsed };
}

// A note next to a move uses the existing hold when possible. New holds
// are inserted in the same edit as the cue, so one undo removes both.
export function explanationPause(segments: readonly StageSegment[], index: number, side: 'before' | 'after') {
  const turn = segments[index];
  if (turn?.kind !== 'move') return;
  const after = side === 'after';
  const adjacent = index + (after ? 1 : -1);
  const prior = segments[adjacent];
  if (prior?.sceneId === turn.sceneId && (prior.kind === 'pause' || prior.kind === 'opening')) {
    return { index: adjacent, part: prior, insert: false };
  }
  const offset = after ? 1 : 0;
  const start = after ? turn.end : turn.start;
  const part: StageSegment = {
    sceneId: turn.sceneId, kind: 'pause', move: turn.move + offset, localStep: turn.localStep + offset,
    start, end: start + 2000,
  };
  return { index: index + offset, part, insert: true };
}

export function timeAtStep(segments: readonly StageSegment[], step: number) {
  return segments[step - 1]?.end ?? 0;
}

export function segmentAtTime(segments: readonly StageSegment[], time: number) {
  return segments.findIndex(segment => segment.end > time && segment.end > segment.start);
}

export function cueAnchorAt(segments: readonly StageSegment[], time: number, edge: 'start' | 'end'): CueAnchor | undefined {
  const segment = edge === 'start'
    ? segments.find(part => part.end > time && part.end > part.start) ?? segments.at(-1)
    : segments.findLast(part => part.start < time && part.end > part.start) ?? segments[0];
  if (!segment) return;
  const { sceneId, kind, move, start, end } = segment;
  return { sceneId, kind, move, fraction: end === start ? 0 : Math.max(0, Math.min(1, (time - start) / (end - start))) };
}

export function cueTimeAt(segments: readonly StageSegment[], anchor: CueAnchor) {
  const scene = segments.filter(part => part.sceneId === anchor.sceneId);
  const segment = scene.find(part => part.kind === anchor.kind && part.move === anchor.move);
  if (segment) return Math.round(segment.start + anchor.fraction * (segment.end - segment.start));
  // If a pause was removed, use the remaining turn boundary at the same move.
  if (anchor.kind === 'pause') return scene.find(part => part.kind === 'move' && part.move === anchor.move)?.start ?? scene.at(-1)?.end;
  return anchor.kind === 'opening' ? scene[0]?.start : scene.at(-1)?.end;
}

export function resolveCueTiming(segments: readonly StageSegment[], timing: CueTiming): CueRange | undefined {
  const start = cueTimeAt(segments, timing.start);
  const end = cueTimeAt(segments, timing.end);
  if (start === undefined || end === undefined) return;
  return { start, end: Math.max(start, end) };
}

export function followingCallout(previous: CueRange, duration: number): CueRange | undefined {
  const length = previous.end - previous.start;
  if (length <= 0 || previous.end >= duration) return;
  return { start: previous.end, end: Math.min(duration, previous.end + length) };
}

// Measure proximity on screen, but commit the exact target timestamp.
export function snapCueRange(range: CueRange, edge: 'start' | 'end' | 'move', duration: number,
  targets: Iterable<number>, pixel: (time: number) => number) {
  let distance = 8;
  let guide: number | undefined;
  let result = range;
  const sides = edge === 'move' ? (['start', 'end'] as const) : [edge];
  const positions = { start: pixel(range.start), end: pixel(range.end) };
  for (const target of targets) {
    const x = pixel(target);
    for (const side of sides) {
      const gap = Math.abs(x - positions[side]);
      if (gap > distance || (gap === distance && guide !== undefined)) continue;
      const candidate = shiftCueRange(range, target - range[side], edge, duration);
      if (candidate[side] !== target) continue;
      distance = gap;
      result = candidate;
      guide = target;
    }
  }
  return { range: result, guide };
}

export function shiftCueRange(range: CueRange, delta: number, edge: 'start' | 'end' | 'move', duration: number): CueRange {
  const minimum = Math.min(50, duration);
  if (edge === 'start') return { start: Math.max(0, Math.min(range.end - minimum, range.start + delta)), end: range.end };
  if (edge === 'end') return { start: range.start, end: Math.min(duration, Math.max(range.start + minimum, range.end + delta)) };
  const length = range.end - range.start || minimum;
  const start = Math.max(0, Math.min(duration - length, range.start + delta));
  return { start, end: start + length };
}
