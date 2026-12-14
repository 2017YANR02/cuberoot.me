import { algOf, lessonTimeline, type CueAnchor, type CueTiming, type ObservationPause } from '../lesson';
import type { Scene, StudioSection } from './studio-model';
import type { StageSegment } from './studio-stage-timeline';

export function removeHint(scene: Scene, key: string, timed: boolean): Scene {
  if (timed) return { ...scene, teachingCues: scene.teachingCues?.filter(cue => cue.id !== key) };
  if (key === 'move') return { ...scene, callout: undefined };
  if (key === 'result' && scene.centerPreview) {
    return { ...scene, centerPreview: { ...scene.centerPreview, result: undefined } };
  }
  return { ...scene, beforeTurnCallouts: scene.beforeTurnCallouts?.filter((_, i) => String(i) !== key) };
}

function withoutMove(moves: Scene['moves'], removed: number) {
  let index = 0;
  const strip = (group: string) => group.split(/\s+/).filter(move => move && index++ !== removed).join(' ');
  return typeof moves === 'string' ? strip(moves) : moves.map(strip).filter(Boolean);
}

// Timings can point into a different scene in the same stage. Keep the edit atomic.
export function removeSegment(section: StudioSection, part: StageSegment): StudioSection {
  const source = section.scenes.find(scene => scene.id === part.sceneId);
  if (!source || part.kind === 'scene') return section;
  const moves = algOf(source.moves).trim().split(/\s+/).filter(Boolean);
  const items = lessonTimeline(moves, source.observationPauses);
  const removed = new Set<number>();
  const pauses: ObservationPause[] = [];
  const removingMove = part.kind === 'move';
  const remaining = moves.length - Number(removingMove);
  items.forEach((item, index) => {
    if (part.kind !== 'opening' && index === part.localStep) {
      removed.add(index);
      return;
    }
    if (item.kind !== 'pause') return;
    const { beforeMove, durationMs } = item.pause;
    const at = removingMove && beforeMove > part.move ? beforeMove - 1 : beforeMove;
    const previous = pauses.at(-1);
    if (previous?.beforeMove === at) {
      // The player supports one observation pause per boundary.
      previous.durationMs = Math.min(60000, previous.durationMs + durationMs);
      removed.add(index);
    } else pauses.push({ beforeMove: at, durationMs });
  });
  const shift = (step: number) => step - [...removed].filter(index => index < step).length;
  function anchor(point: CueAnchor): CueAnchor {
    if (point.sceneId !== part.sceneId || point.kind === 'scene') return point;
    if (point.kind === part.kind && point.move === part.move) {
      const next = Math.min(part.move, remaining);
      if (pauses.some(p => p.beforeMove === next)) return { ...point, kind: 'pause', move: next, fraction: 0 };
      return { ...point, kind: 'move', move: Math.min(next, Math.max(remaining - 1, 0)), fraction: next < remaining ? 0 : 1 };
    }
    return removingMove && point.move > part.move ? { ...point, move: point.move - 1 } : point;
  }
  function retime<T extends { timing?: CueTiming }>(cue: T): T {
    if (!cue.timing) return cue;
    const start = anchor(cue.timing.start), end = anchor(cue.timing.end);
    return start === cue.timing.start && end === cue.timing.end ? cue : { ...cue, timing: { start, end } };
  }
  const scenes = section.scenes.map(scene => {
    const edited = scene === source;
    const next = { ...scene };
    if (edited) {
      if (part.kind === 'opening') next.openingCalloutMs = 0;
      else {
        if (removingMove) next.moves = withoutMove(scene.moves, part.move);
        if (scene.observationPauses) next.observationPauses = pauses;
      }
    }
    if (scene.teachingCues) next.teachingCues = scene.teachingCues.map(cue => {
      const updated = retime(cue);
      return edited ? { ...updated, start: shift(cue.start), end: shift(cue.end) } : updated;
    });
    if (scene.callout) next.callout = retime(scene.callout);
    if (scene.beforeTurnCallouts) next.beforeTurnCallouts = scene.beforeTurnCallouts.map(retime);
    if (scene.centerPreview?.result) next.centerPreview = { ...scene.centerPreview, result: retime(scene.centerPreview.result) };
    return next;
  });
  return { ...section, scenes };
}
