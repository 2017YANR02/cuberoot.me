import { expect, it } from 'vitest';
import { buildStageTimeline, resolveCueTiming } from '@/app/[lang]/tutorial/components/course-template/studio/studio-stage-timeline';
import { reorderStage } from '@/app/[lang]/tutorial/components/course-template/studio/studio-reorder';
import type { Scene } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';

const title = { zh: '示例', en: 'Example' };
const scene = (id: string, moves = ''): Scene => ({ id, moves, title, note: title });
const label = { message: title, targetStickers: ['R1'] };

it('moves an opening shot with its callout and revealed stickers, without moving the stage heading', () => {
  const shots = ['white', 'red', 'green', 'orange', 'blue'].map((id, i) => ({
    ...scene(id), openingCalloutMs: i ? 3400 : 2600,
    beforeTurnCallouts: [{ ...label, message: { zh: id, en: id } }], focus: { centers: [id] },
    ...(i ? {} : { setup: 'x2', stageTitle: { label: title, showOnCube: false } }),
  }));
  const result = reorderStage(shots, 2, 5)!;
  expect(result.scenes.map(s => s.beforeTurnCallouts![0].message.en)).toEqual(['white', 'red', 'orange', 'blue', 'green']);
  expect(result.scenes.at(-1)?.focus).toEqual(shots[2].focus);
  expect(result.index).toBe(4);
  const back = reorderStage(result.scenes, 4, 0)!;
  expect(back.scenes[0]).toMatchObject({ id: 'green', setup: 'x2', stageTitle: shots[0].stageTitle });
  expect(back.scenes.slice(1).every(s => !s.stageTitle && !s.setup)).toBe(true);
  expect(shots[2].id).toBe('green');
});

it('reorders grouped moves, retaining pause and highlight anchors and fractional cross-scene timing', () => {
  const start = { sceneId: 'a', kind: 'move' as const, move: 0, fraction: .25 };
  const shots: Scene[] = [
    { ...scene('a'), moves: ['R U', 'F'], observationPauses: [{ beforeMove: 1, durationMs: 900 }],
      teachingCues: [{ id: 'highlight', kind: 'highlight', start: 0, end: 1, targetStickers: ['R1'] }] },
    { ...scene('b', 'B'), callout: { ...label, timing: { start, end: { ...start, fraction: .75 } } } },
  ];
  const result = reorderStage(shots, 0, 4)!;
  expect(result.scenes[0].moves).toEqual(['U', 'F', 'R']);
  expect(result.scenes[0].observationPauses).toEqual([{ beforeMove: 0, durationMs: 900 }]);
  expect(result.scenes[0].teachingCues![0]).toMatchObject({ start: 3, end: 4 });
  const timing = result.scenes[1].callout!.timing!;
  expect(timing.start).toEqual({ ...start, move: 2 });
  const after = resolveCueTiming(buildStageTimeline(result.scenes).segments, timing)!;
  const before = resolveCueTiming(buildStageTimeline(shots).segments, shots[1].callout!.timing!)!;
  expect(after.end - after.start).toBe(before.end - before.start);
});

it('keeps consecutive pauses distinct and can move a reset into and out of the starting cell', () => {
  const shots = [{ ...scene('a', 'R U'), setup: 'F2', observationPauses: [
    { beforeMove: 0, durationMs: 700 }, { beforeMove: 1, durationMs: 1100 },
  ] }];
  const sorted = reorderStage(shots, 2, 1)!;
  const list = (s: Scene[]) => buildStageTimeline(s).items.map(b => b.kind === 'pause' ? b.pause.durationMs
    : b.kind === 'move' ? b.move : b.kind);
  expect(list(sorted.scenes)).toEqual([700, 1100, 'R', 'U']);
  const cut = reorderStage(shots, -1, 2)!;
  expect(list(cut.scenes)).toEqual([700, 'R', 'checkpoint', 1100, 'U']);
  expect(cut.scenes[1].setup).toBe('F2');
  const restored = reorderStage(cut.scenes, 2, 0)!;
  expect(restored.scenes[0].setup).toBe('F2');
  expect(list(restored.scenes)).toEqual(list(shots));
});

it('keeps the full opening duration when a move goes before the title pause', () => {
  const shots = [{ ...scene('a', 'R U'), openingCalloutMs: 2500, beforeTurnCallouts: [label], stageTitle: { label: title } }];
  const result = reorderStage(shots, 2, 0)!;
  expect(buildStageTimeline(result.scenes).duration).toBe(buildStageTimeline(shots).duration);
  expect(reorderStage(shots, 1, 2)).toBeUndefined();
});
