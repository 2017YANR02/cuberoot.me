import { expect, it } from 'vitest';
import { AllFaces, CubeData, parseAlgorithm } from '@cuberoot/visualcube';
import { crossDocument } from '@/app/[lang]/tutorial/3x3-cross/course-document';
import { crossDocumentForStep } from '@/app/[lang]/tutorial/3x3-cross/collection';
import { exactMean, getExactCell } from '@/app/[lang]/scramble/stats/_data/exact_dist';
import { algOf } from '@/app/[lang]/tutorial/components/course-template/lesson';
import { caseSection } from '@/app/[lang]/tutorial/components/course-template/studio/gallery-demo';
import { sceneCheckpoint } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';

const sections = crossDocument.chapters.flatMap(chapter => chapter.sections);
const section = (id: string) => sections.find(item => item.id === id)!;
const solvedCross = 'DF DR DB DL';

// Read sticker destinations, including orientation, after the actual moves in the editor.
function position(setup: string) {
  const cube = new CubeData(3, Object.fromEntries(AllFaces.map((side, i) =>
    [side, Array.from({ length: 9 }, (_, j) => 'URFDLB'[i] + j)])));
  for (const move of parseAlgorithm(setup)) cube.turn(move);
  const face = (sticker: string) => 'URFDLB'[AllFaces.findIndex(side => cube.faces[side].includes(sticker))];
  const piece = (ids: string) => ids.split(' ').map(face).join('');
  const cross = ['U5 R1', 'U7 F1', 'U3 L1', 'U1 B1'].map(piece).join(' ');
  const slots = ['U8 R0 F2 R3 F5', 'U2 R2 B0 R5 B3', 'U6 L2 F0 L5 F3', 'U0 L0 B2 L3 B5'].map(piece);
  const solved = ['DFRFR', 'DFLFL', 'DBRBR', 'DBLBL'];
  return { cross, center: face('U4'), first: slots[0], pairs: slots.filter((slot, i) => slot === solved[i]).length };
}

function afterStage(id: string, index: number) {
  const item = section(id);
  return position(sceneCheckpoint(item, index).setup + ' ' + algOf(item.scenes[index].moves));
}

it('teaches edge types, relative positions and linked moves before their applications', () => {
  const main = crossDocument.chapters.slice(1, 7).map(chapter =>
    chapter.sections.filter(item => !item.dialogParentId).map(item => item.id));
  expect(main).toEqual([
    ['good-bad', 'edge-turns', 'count-edges'],
    ['relative', 'incorrect', 'pairs', 'seesaw', 'v-shape', 'reference-edges', 'priority'],
    ['independent', 'down', 'hide', 'relocate', 'replace'],
    ['link', 'reverse-link', 'more-links'],
    ['two-gen', 'grip'],
    ['examples', 'training', 'full-cross', 'blind', 'untimed', 'timed'],
  ]);
});

it('introduces the yellow cross before the original edge tracking prompt', () => {
  expect(section('feliks-replay').dialogParentId).toBe('relocate');
  const first = section('feliks-replay').scenes[0];
  expect(first.openingCalloutMs).toBe(3000);
  const cues = first.beforeTurnCallouts!;
  expect(cues).toHaveLength(2);
  expect(cues[0].message.zh).toContain('顺时针');
  expect(cues[0].message.en).toContain('clockwise');
  expect(cues[1]).toMatchObject({ targetStickers: ['D1'] });
});

it('exposes the original collection only on the direct lesson-9 URL', () => {
  expect(crossDocument.chapters).toHaveLength(8);
  for (const step of [null, 'lesson-1', 'lesson-8', 'lesson-90']) {
    expect(crossDocumentForStep(step)).toBe(crossDocument);
  }
  const { chapters } = crossDocumentForStep('lesson-9');
  expect(chapters.slice(0, 8)).toEqual(crossDocument.chapters);
  const collection = chapters[8];
  expect(collection.id).toBe('collection');
  expect(collection.sections).toHaveLength(15);
  expect(collection.sections[0].cards).toHaveLength(5);
  for (const card of collection.sections[0].cards!) {
    expect(collection.sections.some(section => section.id === card.sectionId)).toBe(true);
  }
});

it('keeps practice dialogs reachable and reproduces each card on the editor timeline', () => {
  for (const chapter of crossDocument.chapters) {
    const parents = new Set(chapter.sections.filter(s => !s.dialogParentId).map(s => s.id));
    expect(new Set(chapter.sections.map(s => s.id)).size).toBe(chapter.sections.length);
    for (const s of chapter.sections) {
      if (s.dialogParentId) expect(parents.has(s.dialogParentId), s.id).toBe(true);
    }
  }
  const examples = section('full-cross');
  const starts = ['UR FR UF RD', 'FU RD LU FL', 'FU RU DL BL', 'LU DB DR FD'];
  expect(examples.diagrams).toHaveLength(starts.length);
  examples.diagrams!.forEach((card, index) => {
    const view = caseSection(examples, card, false);
    const scene = view.scenes[0];
    expect(afterStage('practice-scrambles', index)).toEqual(position(view.demo.setup));
    expect(position(view.demo.setup).cross).toBe(starts[index]);
    expect(position(view.demo.setup + ' ' + algOf(scene.moves))).toMatchObject({ center: 'D', cross: solvedCross });
    const pauses = scene.observationPauses!;
    expect(pauses.length).toBeGreaterThan(0);
    expect(scene.teachingCues?.map(cue => cue.start)).toEqual(pauses.map((pause, i) => pause.beforeMove + i));
  });
});

it('compares the same scramble in two fixed grips, without a finishing cube rotation', () => {
  const lesson = section('white-down');
  expect(lesson.independentStages).toBe(true);
  expect(lesson.scenes).toHaveLength(2);
  const [top, bottom] = lesson.scenes;
  expect(position(top.setup!)).toEqual(position(bottom.setup! + ' z2'));
  for (const [i, scene] of lesson.scenes.entries()) {
    let setup = scene.setup!;
    for (const turn of algOf(scene.moves).split(' ')) {
      setup += ' ' + turn;
      expect(position(setup).center).toBe(i === 0 ? 'U' : 'D');
    }
    expect(position(setup).cross).toBe(position(i === 0 ? '' : 'z2').cross);
  }
});

it('quotes the site distribution for a single color, opposite colors and all colors', () => {
  const stats = section('move-count');
  expect(stats.links![0].href).toContain('set=exact');
  for (const colors of ['W', 'WY', 'BGORWY']) {
    const cell = getExactCell('cross', 'unfixed', colors);
    if (!cell || cell.kind !== 'full') throw new Error(colors);
    for (const text of [stats.demo.intro.zh, stats.demo.intro.en]) {
      expect(text).toContain(exactMean(cell).toFixed(2));
      if (colors === 'W') expect(text).toContain(cell.counts[8]);
    }
  }
});

it('uses a full-color search instead of autoplay and counts each bad edge separately', () => {
  expect(section('find').scenes).toHaveLength(0);
  expect(section('find').customContent?.[0].type).toBe('find-white-edges');
  expect(section('count-edges').scenes.map(scene =>
    scene.beforeTurnCallouts!.map(cue => 'targetStickers' in cue ? cue.targetStickers : []).filter(ids => ids?.length)
  )).toEqual([[['U5']], [['U7'], ['U1']], [['U7'], ['U3'], ['U1'], ['U5']]]);
  for (const item of sections) for (const link of item.links ?? []) expect(link.href).toMatch(/^\/[^/]/);
});

it('replaces both misplaced bottom edges', () => {
  expect(position(section('three-references').demo.setup).cross).toBe('DF BR DL DR');
  expect(afterStage('three-references', 0).cross).toBe(solvedCross);
});

it('uses one scramble for blind practice and pauses after two, then three correct edges', () => {
  const practice = section('blind-progression');
  expect(practice.scenes).toHaveLength(3);
  practice.scenes.forEach((scene, i) => {
    expect(scene.setup).toBe(practice.demo.setup);
    expect(scene.showAlg).toBe(false);
    const turns = algOf(scene.moves).split(' ');
    const stop = scene.observationPauses?.[0]?.beforeMove ?? turns.length;
    const seen = position(scene.setup + ' ' + turns.slice(0, stop).join(' ')).cross.split(' ');
    expect(seen.filter((edge, index) => edge === solvedCross.split(' ')[index])).toHaveLength(i + 2);
    expect(afterStage(practice.id, i).cross).toBe(solvedCross);
  });
});

it('shows why the order matters for the first pair even when both orders solve the cross', () => {
  const item = section('influence');
  expect(afterStage('pair-setups', 0)).toEqual(position(section('predict-first').demo.setup));
  expect(afterStage('pair-setups', 1)).toEqual(position(item.demo.setup));
  expect(item.demo.setup).toBe(section('track-first').demo.setup);
  expect(afterStage('influence', 0)).toMatchObject({ cross: solvedCross, first: 'LUFUF', pairs: 0 });
  expect(position(item.demo.setup + ' ' + item.scenes[0].supplement!.moves))
    .toMatchObject({ cross: solvedCross, first: 'RDFUF', pairs: 0 });
  expect(afterStage('influence', 1)).toMatchObject({ cross: solvedCross, pairs: 1 });
  expect(section('predict-first').demo.setup).toBe(section('check-first').demo.setup);
  expect(afterStage('check-first', 0)).toMatchObject({ cross: solvedCross, first: 'RFUUB' });
  expect(afterStage('check-first', 1)).toMatchObject({ cross: solvedCross, first: 'DFRFR' });
});

it('distinguishes pairs solved with the last cross turn from pairs added afterwards', () => {
  for (const [i, count] of [1, 2, 3, 4].entries()) {
    const id = i === 0 ? 'one-with-cross' : 'more-with-cross';
    const stage = i === 0 ? 1 : i - 1;
    const view = section(id);
    const moves = algOf(view.scenes[stage].moves).split(' ');
    const beforeLast = sceneCheckpoint(view, stage).setup + ' ' + moves.slice(0, -1).join(' ');
    expect(position(beforeLast).cross).not.toBe(solvedCross);
    expect(afterStage(id, stage)).toMatchObject({ cross: solvedCross, pairs: count });
    expect(afterStage('more-after-cross', i)).toMatchObject({ cross: solvedCross, pairs: count });
  }
});
