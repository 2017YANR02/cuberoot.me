import { cueRange, type CueTiming, type ObservationPause, type TeachingCue } from '../lesson';
import type { Scene } from './studio-model';
import { buildStageTimeline, cueAnchorAt, resolveCueTiming, segmentAtTime, timeAtStep,
  type CueRange, type StageSegment } from './studio-stage-timeline';

type Block = { part: StageSegment; scene: Scene; move?: string; group?: number };
type Run = { checkpoint?: Block; blocks: Block[] };

export function initialCheckpoint(scene?: Scene) {
  if (scene?.setup !== undefined) return { zh: '重设魔方状态', en: 'Reset cube state' };
  if (scene?.inspection || scene?.sceneRotBeforeTurn) return { zh: '切换视角', en: 'Change view' };
}

// A stage's initial reset or view occupies the start cell (-1). All other cells use
// their zero-based item index. The insertion boundary is measured before removal.
export function reorderStage(scenes: Scene[], from: number, boundary: number) {
  const old = buildStageTimeline(scenes);
  if (boundary === from || boundary === from + 1 || !scenes.length) return;
  const groups = new Map(scenes.map(scene => [scene.id, typeof scene.moves === 'string' ? []
    : scene.moves.flatMap((group, i) => group.trim().split(/\s+/).filter(Boolean).map(() => i))]));
  const blocks: Block[] = old.segments.map((part, i) => {
    const scene = scenes.find(item => item.id === part.sceneId)!;
    const item = old.items[i];
    return { part, scene, move: item.kind === 'move' ? item.move : undefined, group: groups.get(scene.id)?.[part.move] };
  });
  const initialReset = !!initialCheckpoint(scenes[0]);
  if (initialReset) blocks.unshift({ scene: scenes[0], part: {
    sceneId: scenes[0].id, kind: 'scene', localStep: 0, move: 0, start: 0, end: 0,
  } });
  const offset = Number(initialReset);
  if (!blocks[from + offset] || boundary < -offset || boundary > old.items.length) return;
  const [dragged] = blocks.splice(from + offset, 1);
  blocks.splice(boundary + offset - Number(from < boundary), 0, dragged);

  // Openings retain their own focus, callouts and color transitions. Split
  // a run for adjacent pauses: one scene can store only one pause per move.
  const bodies = new Set(blocks.filter(block => block.part.kind !== 'scene').map(block => block.scene));
  const runs: Run[] = [];
  for (const block of blocks) {
    const last = runs.at(-1);
    const prev = last?.blocks.at(-1);
    if (block.part.kind === 'scene') runs.push({ checkpoint: block, blocks: [] });
    else if (last && !prev && last.checkpoint && bodies.has(last.checkpoint.scene)) last.blocks.push(block);
    else if (prev && block.scene === prev.scene && block.part.kind !== 'opening'
      && !(block.part.kind === 'pause' && prev.part.kind === 'pause')) last!.blocks.push(block);
    else runs.push({ blocks: [block] });
  }

  const primary = new Map<Scene, Run>();
  for (const run of runs) {
    const first = run.blocks[0];
    if (first && (!primary.has(first.scene) || first.part.kind === 'opening')) primary.set(first.scene, run);
  }
  for (const run of runs) {
    if (run.checkpoint && !primary.has(run.checkpoint.scene)) primary.set(run.checkpoint.scene, run);
  }

  const output = runs.map((run, index): Scene => {
    const source = run.blocks[0]?.scene ?? run.checkpoint!.scene;
    const main = primary.get(source) === run;
    const reset = run.checkpoint?.scene;
    const pauses: ObservationPause[] = [];
    const notation: string[][] = [];
    let count = 0, group: number | undefined;
    for (const { move, part, group: nextGroup } of run.blocks) {
      if (move) {
        if (!count || group !== nextGroup) notation.push([]);
        notation.at(-1)!.push(move);
        group = nextGroup;
        count++;
      } else if (part.kind === 'pause') pauses.push({ beforeMove: count, durationMs: part.end - part.start });
    }
    const moves = notation.map(tokens => tokens.join(' '));
    const result: Scene = {
      ...(main ? source : { id: crypto.randomUUID(), title: source.title, note: { zh: '', en: '' }, showAlg: source.showAlg }),
      moves: typeof source.moves === 'string' ? moves.join(' ') : moves,
      observationPauses: pauses.length ? pauses : undefined,
      stageTitle: index === 0 ? scenes[0].stageTitle : undefined,
      setup: reset?.setup,
    };
    result.sceneRotBeforeTurn = reset?.sceneRotBeforeTurn;
    result.inspection = reset?.inspection;
    if (!main && source.focus) result.focus = source.focus;
    if (reset?.stickerPaint) result.stickerPaint = reset.stickerPaint;
    if (main && source.setup !== undefined && !reset) result.stickerPaint = undefined;
    // A visible stage title contributes time to the first opening. Keep the
    // block's total time when the heading stays behind or moves to a new shot.
    const opening = run.blocks[0]?.part;
    if (opening?.kind === 'opening' && result.stageTitle !== source.stageTitle) {
      const item = buildStageTimeline([result]).items[0];
      if (item?.kind === 'opening-pause' && item.durationMs !== opening.end - opening.start) {
        const reading = (opening.end - opening.start - item.fixedMs) / item.readings;
        if (reading >= 100 && reading <= 60000) result.openingCalloutMs = reading;
        else if (result.stageTitle) result.stageTitle = { ...result.stageTitle, showOnCube: false };
      }
    }
    if (opening?.kind !== 'opening' && (!main || result.stageTitle?.colors)) result.openingCalloutMs = 0;
    return result;
  });

  // A heading-only first shot has no cell to drag. Keep it and its notes.
  const prefix = !initialReset && !bodies.has(scenes[0]) ? 1 : 0;
  if (prefix) {
    output[0].stageTitle = undefined;
    output.unshift({ ...scenes[0] });
  }
  const next = buildStageTimeline(output);
  const mapping = new Map<StageSegment, StageSegment>();
  let selected = 0;
  runs.forEach((run, i) => {
    const span = next.spans[i + prefix];
    const parts = next.segments.filter(s => s.sceneId === span.scene.id);
    const checkpoint = parts.find(s => s.kind === 'scene');
    if (checkpoint && run.checkpoint) mapping.set(run.checkpoint.part, checkpoint);
    const body = parts.filter(s => s.kind !== 'scene');
    run.blocks.forEach((block, j) => {
      if (body[j]) mapping.set(block.part, body[j]);
    });
    if (run.checkpoint === dragged || run.blocks.includes(dragged)) selected = i + prefix;
  });

  // Anchor the start to its original block, even for cues owned by another
  // scene. Retain the duration of ranges spanning more than one block.
  function relocate(range: CueRange): CueTiming | undefined {
    const part = old.segments[segmentAtTime(old.segments, range.start)];
    const target = mapping.get(part);
    if (!target || range.start === range.end) return;
    const length = range.end - range.start;
    const startMs = Math.max(0, Math.min(next.duration - length, target.start + range.start - part.start));
    const start = cueAnchorAt(next.segments, startMs, 'start');
    const end = cueAnchorAt(next.segments, startMs + length, 'end');
    return start && end ? { start, end } : undefined;
  }
  function retime<T extends { timing?: CueTiming }>(cue: T): T {
    if (!cue.timing) return cue;
    // A moved pause must not detach unrelated annotations from their moves.
    // Follow both original blocks unless their relative order has reversed.
    if (dragged.part.kind === 'pause') {
      const remap = (anchor: CueTiming['start']) => {
        const original = old.segments.find(s => s.sceneId === anchor.sceneId
          && s.kind === anchor.kind && s.move === anchor.move);
        const mapped = original && mapping.get(original);
        return mapped ? { ...anchor, sceneId: mapped.sceneId, kind: mapped.kind, move: mapped.move } : anchor;
      };
      const start = remap(cue.timing.start), end = remap(cue.timing.end);
      const range = resolveCueTiming(next.segments, { start, end });
      if (range && range.end > range.start) return { ...cue, timing: { start, end } };
    }
    const range = resolveCueTiming(old.segments, cue.timing);
    if (!range) return cue;
    const timing = relocate(range);
    if (!timing) return cue;
    const unchanged = resolveCueTiming(next.segments, cue.timing);
    if (unchanged && unchanged.start === resolveCueTiming(next.segments, timing)?.start
      && unchanged.end - unchanged.start === range.end - range.start) return cue;
    return { ...cue, timing };
  }
  for (const scene of output) {
    if (scene.beforeTurnCallouts) scene.beforeTurnCallouts = scene.beforeTurnCallouts.map(retime);
    if (scene.callout) scene.callout = retime(scene.callout);
    if (scene.centerPreview?.result) scene.centerPreview = { ...scene.centerPreview, result: retime(scene.centerPreview.result) };
    if (scene.teachingCues) scene.teachingCues = [];
  }
  for (const span of old.spans) {
    for (const cue of span.scene.teachingCues ?? []) {
      const range = cueRange(cue, span.items.length);
      const point = range.start === range.end;
      const source = old.segments[span.offset + range.start - Number(point && range.start > 0)];
      const dest = mapping.get(source);
      const owner = output.find(s => s.id === span.scene.id) ?? output[0];
      let scene = owner;
      let updated: TeachingCue = retime(cue);
      if (!cue.timing && dest && span.items.length) {
        scene = output.find(s => s.id === dest.sceneId)!;
        const start = dest.localStep + Number(point && range.start > 0);
        const end = start + range.end - range.start;
        updated = { ...cue, start, end };
        if (end - start > 1) updated.timing = relocate({
          start: timeAtStep(old.segments, span.offset + range.start),
          end: timeAtStep(old.segments, span.offset + range.end),
        });
      }
      scene.teachingCues = [...scene.teachingCues ?? [], updated];
    }
  }
  const part = mapping.get(dragged.part);
  return { scenes: output, sceneId: output[selected].id, index: part ? next.segments.indexOf(part) : -1,
    step: part?.kind === 'move' ? part.localStep + 1 : part?.localStep ?? 0 };
}
