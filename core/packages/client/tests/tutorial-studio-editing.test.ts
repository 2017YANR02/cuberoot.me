import { expect, it } from 'vitest';
import { adjustMarks, toggleMark } from '@/app/[lang]/tutorial/components/course-template/CalloutText';
import { blankDocument, duplicateScene, newSection, renameOutlineItem, sectionOptions, type Scene, type StudioSection } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';
import { restoreDraft, savedDraft } from '@/app/[lang]/tutorial/components/course-template/studio/studio-changes';
import { caseSection, editCase } from '@/app/[lang]/tutorial/components/course-template/studio/gallery-demo';
import { reorderStage } from '@/app/[lang]/tutorial/components/course-template/studio/studio-reorder';
import { buildStageTimeline, explanationPause, resolveCueTiming } from '@/app/[lang]/tutorial/components/course-template/studio/studio-stage-timeline';
import { calloutTipOffset, placeAnchoredCallout } from '@/app/[lang]/tutorial/components/tutorial-callout-position';

const title = { zh: '先做 R', en: 'Start with R' };
const marks = { zh: [{ start: 3, end: 4, kind: 'formula' as const }] };
const bubble = { id: 'intro', kind: 'callout' as const, start: 0, end: 1,
  targetStickers: [], message: title, tone: 'green' as const, followSticker: 'R3', marks };

it('keeps external data, bilingual marks and sticker binding through ordinary edits and draft export', () => {
  const section = newSection();
  const opaque = [{ id: 'figure', type: 'example@2', data: { nodes: [{ id: 1, custom: [null, 'x'] }] } }];
  section.customContent = opaque;
  section.scenes[0].teachingCues = [bubble];
  const document = { ...blankDocument(), chapters: [{ id: 'chapter', title, sections: [section] }] };
  const base = structuredClone(document);
  section.demo.title = title;
  const file = JSON.parse(JSON.stringify(savedDraft('template', { document, base })));
  const restored = restoreDraft('template', file)!;
  expect(restored.document).toEqual(document);
  expect(restored.base).toEqual(base);
  expect(restoreDraft('template', document)?.legacy).toBe(true);
  const raw = file.chapters[0].sections[0];
  const cue = raw.scenes[0].teachingCues[0];
  cue.followSticker = 'unknown';
  expect(restoreDraft('template', file)).toBeNull();
  cue.followSticker = 'R3';
  cue.marks.zh[0].end = 2;
  expect(restoreDraft('template', file)).toBeNull();
  cue.marks.zh[0].end = 4;
  raw.customContent.push(...opaque);
  expect(restoreDraft('template', file)).toBeNull();
});

it('preserves custom case fields and the other solution while converting a legacy pause to a timed cue', () => {
  const pause = { afterMove: 1, durationMs: 750, message: title, targetStickers: ['R1'] };
  const supplement = { label: title, note: title, moves: 'U F' };
  const explanation = { moves: 'R U', pause, supplement, extra: { version: 2 } };
  const gallery: StudioSection = { ...newSection(), kind: 'gallery', diagrams: [
    { id: 'example', title, note: title, order: 3, setup: '', focus: {}, hideUnselected: false, opacity: 1, explanation },
  ] };
  const updated = editCase(gallery, 'example', false, s => ({
    ...s, scenes: [{ ...s.scenes[0], teachingCues: [bubble] }],
  }));
  const result = updated.diagrams![0];
  expect(result.explanation).toMatchObject({ extra: explanation.extra, supplement, teachingCues: [bubble] });
  expect(result.explanation?.pause).toBeUndefined();
  expect(caseSection(updated, result, false).scenes[0].observationPauses).toEqual([{ beforeMove: 1, durationMs: 750 }]);
  expect(caseSection(updated, result, true).scenes[0].moves).toBe('U F');
  expect(gallery.diagrams![0].explanation?.pause).toBe(pause);
});

it('keeps independent marks across insertions, deletion, recoloring and partial unbolding', () => {
  const bold = { kind: 'bold' as const, start: 0, end: 5 };
  const blue = { kind: 'blue' as const, start: 1, end: 3 };
  expect(toggleMark([bold], { ...bold, start: 2, end: 4 })).toEqual([{ ...bold, end: 2 }, { ...bold, start: 4 }]);
  expect(toggleMark([bold, blue], { ...blue, kind: 'green' })).toEqual([bold, { ...blue, kind: 'green' }]);
  expect(adjustMarks([blue], 'aRUbc', '先aRUbc')).toEqual([{ ...blue, start: 2, end: 4 }]);
  expect(adjustMarks([bold, blue], 'aRUbc', 'abc')).toEqual([{ ...bold, end: 3 }]);
});

it('moves a pause with its fractional bubble and highlight, leaving the chosen turns in order', () => {
  const anchor = { sceneId: 'a', kind: 'pause' as const, move: 1, fraction: .25 };
  const timing = { start: anchor, end: { ...anchor, fraction: .75 } };
  const turn = { ...anchor, kind: 'move' as const, move: 0, fraction: 0 };
  const scene: Scene = { id: 'a', title, note: title, moves: "R U R'", observationPauses: [{ beforeMove: 1, durationMs: 1000 }],
    teachingCues: [
      { ...bubble, timing },
      { id: 'light', kind: 'highlight', targetStickers: ['R1'], start: 1, end: 2 },
      { ...bubble, id: 'range', timing: { start: turn, end: { ...turn, move: 1, fraction: 1 } } },
    ] };
  const { scenes } = reorderStage([scene], 1, 3)!;
  expect(scenes[0].moves).toBe(scene.moves);
  expect(scenes[0].observationPauses).toEqual([{ beforeMove: 2, durationMs: 1000 }]);
  const [caption, light, range] = scenes[0].teachingCues!;
  const { segments } = buildStageTimeline(scenes);
  const at = segments[2].start;
  expect(resolveCueTiming(segments, caption.timing!)).toEqual({ start: at + 250, end: at + 750 });
  expect(light).toMatchObject({ start: 2, end: 3 });
  expect(resolveCueTiming(segments, range.timing!)).toEqual({ start: 0, end: at });
});

const rect = (x: number, y: number, width: number, height: number) =>
  ({ x, y, width, height, left: x, top: y, right: x + width, bottom: y + height }) as DOMRect;
it.each([[0, 0], [1, 1], [.99, .01], [.15, .93], [.5, .5]])('holds the apex at (%s, %s) while fitting the text', (x, y) => {
  for (const canvas of [rect(120, 50, 340, 180), rect(100, 200, 550, 410)]) {
    const box = placeAnchoredCallout({ x, y, tail: 'bottom' }, canvas, () => rect(0, 0, 145, 36), []);
    const { tail, scale, width, height, tip } = box;
    const offset = calloutTipOffset(tail, width, height);
    const vertical = tail === 'top' || tail === 'bottom';
    expect(box.x + (vertical ? tip : offset.x) * scale).toBeCloseTo(canvas.width * x);
    expect(box.y + (vertical ? offset.y : tip) * scale).toBeCloseTo(canvas.height * y);
    expect(Math.min(box.x, box.y)).toBeGreaterThanOrEqual(-.001);
    expect(box.x + width * scale).toBeLessThanOrEqual(canvas.width + .001);
    expect(box.y + height * scale).toBeLessThanOrEqual(canvas.height + .001);
  }
});

it('chooses another side when two notes point to the same sticker', () => {
  const point = { x: .5, y: .5, tail: 'bottom' as const };
  const canvas = rect(80, 60, 480, 300);
  const measure = () => rect(0, 0, 120, 48);
  const first = placeAnchoredCallout(point, canvas, measure, []);
  const occupied = rect(first.x + canvas.left, first.y + canvas.top, first.width, first.height);
  const second = placeAnchoredCallout(point, canvas, measure, [occupied]);
  expect(second.y + canvas.top).toBeGreaterThan(occupied.bottom);
});

it('gives copy-local cue anchors a new owner without retargeting other scenes or editing the source', () => {
  const start = { sceneId: 'original', kind: 'move' as const, move: 0, fraction: 0 };
  const timing = { start, end: { ...start, sceneId: 'other', fraction: 1 } };
  const label = { ...bubble, timing };
  const scene: Scene = { id: 'original', title, note: title, moves: 'R',
    callout: label, beforeTurnCallouts: [label], teachingCues: [label] };
  const copy = duplicateScene(scene);
  expect(copy.id).not.toBe(scene.id);
  for (const cue of [copy.callout, copy.beforeTurnCallouts![0], copy.teachingCues![0]]) {
    expect(cue?.timing?.start.sceneId).toBe(copy.id);
    expect(cue?.timing?.end.sceneId).toBe('other');
  }
  expect(scene.callout?.timing?.start.sceneId).toBe('original');
});

it('moves tracked text clear of the target while keeping the apex on the projected sticker', () => {
  const canvas = rect(100, 100, 400, 320);
  const box = placeAnchoredCallout({ x: .45, y: .55, tail: 'top' }, canvas, () => rect(0, 0, 120, 32), [], true);
  expect(box.y).toBeGreaterThan(200);
  expect(box.y - box.reach * box.scale).toBeCloseTo(.55 * canvas.height);
  expect(box.x + box.tip * box.scale).toBeCloseTo(.45 * canvas.width);
});

it('reuses the opening and the same inter-move pause from either side', () => {
  const scene = { ...newSection().scenes[0], moves: "R' F R", openingCalloutMs: 1800,
    observationPauses: [{ beforeMove: 1, durationMs: 3000 }] };
  const { segments } = buildStageTimeline([scene]);
  expect(explanationPause(segments, 1, 'before')).toEqual({ index: 0, part: segments[0], insert: false });
  expect(explanationPause(segments, 1, 'after')).toEqual({ index: 2, part: segments[2], insert: false });
  expect(explanationPause(segments, 3, 'before')).toEqual({ index: 2, part: segments[2], insert: false });
  expect(explanationPause(segments, 2, 'before')).toBeUndefined();
});

it('plans a new hold at the correct local move including the beginning and end of a case', () => {
  const scene = { ...newSection().scenes[0], moves: 'R U' };
  const { segments, duration } = buildStageTimeline([scene]);
  const first = explanationPause(segments, 0, 'before');
  expect(first).toMatchObject({ index: 0, insert: true, part: { start: 0, end: 2000, move: 0, localStep: 0 } });
  expect(explanationPause(segments, 1, 'after')).toMatchObject({
    index: 2, insert: true, part: { start: duration, end: duration + 2000, move: 2, localStep: 2 },
  });
  expect(explanationPause(segments, 0, 'after')).toEqual(explanationPause(segments, 1, 'before'));
  expect(segments.map(part => part.kind)).toEqual(['move', 'move']);
});

it('round-trips all supported section layouts and keeps separate navigation labels intact', () => {
  const sections = sectionOptions.map(([kind]) => newSection(kind, 4));
  const section = sections[0];
  const doc = { ...blankDocument(), chapters: [{ id: 'lesson', title, sections }] };
  const target = { chapterId: 'lesson', sectionId: section.id };
  const unlabelled = renameOutlineItem(doc, target, 'en', 'Hidden edges');
  expect(unlabelled.chapters[0].sections[0].demo.title).toEqual({ zh: section.demo.title.zh, en: 'Hidden edges' });
  section.navTitle = { zh: '短标题', en: 'Short' };
  const renamed = renameOutlineItem(doc, target, 'zh', '藏移回');
  const copy = renameOutlineItem(renamed, { ...target, sceneId: section.scenes[0].id }, 'zh', '先藏绿棱');
  expect(copy.chapters[0].sections[0].navTitle).toEqual({ zh: '藏移回', en: 'Short' });
  expect(copy.chapters[0].sections[0].demo.title).toEqual(section.demo.title);
  expect(copy.chapters[0].sections[0].scenes[0].title.zh).toEqual('先藏绿棱');
  expect(copy.chapters[0].sections.find(s => s.kind === 'gallery')?.diagrams?.map(d => d.order)).toEqual([4, 4]);
  const draft = savedDraft('4x4-beginner', { document: copy, base: doc });
  expect(restoreDraft('4x4-beginner', JSON.parse(JSON.stringify(draft)))?.document).toEqual(copy);
  expect(section.navTitle.zh).toEqual('短标题');
});
