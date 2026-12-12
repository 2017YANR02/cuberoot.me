import {
  FTO_EIF_FACE_KEYS, ftoEifPieceMask, ftoEifStickerPermutation, ftoEifStickerState,
  type FtoEifFaceKey, type FtoEifStickerKey,
} from '@cuberoot/shared/fto-notation';
import type { Chapter, Lesson } from './lesson-model';
import { words as t } from './lesson-model';

const facelets = Object.keys(ftoEifStickerPermutation('')) as FtoEifStickerKey[];
const hexagon = [2, 3, 4, 6, 7, 8] as const;
const edgePositions = [3, 6, 8] as const;
const cornerPositions = [1, 5, 9] as const;
const center = (face: FtoEifFaceKey) => hexagon.map(index => `${face}${index}` as const);
const whiteCenter = center('b');
const sideCenters = [...whiteCenter, ...center('r'), ...center('l'), ...center('u')];
const whiteTriples = [
  ['b1', 'd2', 'e7'], ['b5', 'd4', 'i7'], ['b9', 'e4', 'i2'],
] as const;
const whiteCenterView = { x: 1.06, y: 0.22, z: 0 };
const yellowPairs = [['f1', 'f2', 'e2'], ['f5', 'f4', 'i4'], ['f9', 'f7', 'd7']] as const;

export function lessonEnd(lesson: Lesson) {
  return [lesson.setup, ...lesson.phases.map(phase => phase.alg)].filter(Boolean).join(' ');
}

function anchorsInState(setup: string, slots: readonly FtoEifStickerKey[]) {
  const permutation = ftoEifStickerPermutation(setup);
  const anchors = new Map<number, FtoEifStickerKey>();
  for (const slot of slots) {
    const home = permutation[slot];
    anchors.set(ftoEifPieceMask(home), home);
  }
  return [...anchors.values()];
}

function placedWhiteTriples(setup: string) {
  const state = ftoEifStickerState(setup);
  return whiteTriples.filter(([corner, ...triangles]) =>
    state[corner] === 'b' && triangles.every(slot => state[slot] === slot[0])).flat();
}

function pairedTopSlots(setup: string): FtoEifStickerKey[] {
  const state = ftoEifStickerState(setup);
  return yellowPairs.flatMap(([corner, upper, side]) => {
    const triangle = state[upper] !== 'f' ? upper : side;
    return [corner, triangle];
  });
}

function layerByLayerSlots(lessonId: string): FtoEifStickerKey[] | undefined {
  const yellowEdges = edgePositions.map(index => `f${index}` as const);
  const yellowLayer = [...yellowEdges, ...cornerPositions.map(index => `f${index}` as const)];
  const edges = FTO_EIF_FACE_KEYS.flatMap(face => edgePositions.map(index => `${face}${index}` as const));
  const yellowAndMiddle = [...yellowLayer, ...edges.filter(slot => !whiteCenter.some(white => ftoEifPieceMask(white) === ftoEifPieceMask(slot)))];
  const corners = cornerPositions.map(index => `b${index}` as const);
  if (lessonId === 'yellow-edges') return yellowEdges;
  if (lessonId.startsWith('yellow-corners')) return yellowLayer;
  if (lessonId.startsWith('middle-')) return yellowAndMiddle;
  if (lessonId === 'white-corners') return [...yellowAndMiddle, ...corners];
  if (lessonId.startsWith('white-edges')) return [...yellowLayer, ...edges, ...corners];
  return undefined;
}

export function lessonFocus(chapterId: string, lesson: Lesson) {
  const end = lessonEnd(lesson);
  switch (chapterId) {
    case 'white-center':
      if (lesson.id === 'build-small-trapezoid') {
        return anchorsInState(end, ['b3', 'b4', 'b8', 'u2', 'u3', 'u6']);
      }
      return lesson.id === 'white-center'
        ? anchorsInState(end, ['b3', 'b4', 'b8'])
        : anchorsInState(end, whiteCenter);
    case 'white-triples':
      return anchorsInState(end, [...whiteCenter, ...placedWhiteTriples(end)]);
    case 'side-centers':
      return [...new Set([
        ...anchorsInState(end, [...(lesson.id === 'side-centers' ? [...whiteCenter, ...center('r')] : sideCenters), ...placedWhiteTriples(end)]),
        ...anchorsInState(lesson.setup, placedWhiteTriples(lesson.setup)),
      ])];
    case 'last-white':
      return anchorsInState(lesson.id.startsWith('extract-') ? lesson.setup : end, [...sideCenters, ...whiteTriples.flat()]);
    case 'pair-formation':
      return anchorsInState(end, [...sideCenters, ...whiteTriples.flat(), ...pairedTopSlots(end)]);
    case 'two-look':
      if (!['two-look', 'orient-hedge', 'orient-both'].includes(lesson.id)) return undefined;
      return anchorsInState(end, facelets.filter(slot => slot !== 'e2' && slot !== 'i4'));
    case 'layer-by-layer': {
      const slots = layerByLayerSlots(lesson.id);
      return slots && anchorsInState(end, slots);
    }
  }
}

export function phaseFocus(lesson: Lesson, phaseIndex: number) {
  if (lesson.id === 'white-triples' && phaseIndex === 0) {
    const firstEnd = [lesson.setup, lesson.phases[0].alg].join(' ');
    return anchorsInState(firstEnd, [...whiteCenter, ...placedWhiteTriples(firstEnd)]);
  }
  return undefined;
}

const chapterGoals = {
  basics: { last: 'flips', note: t('从复原状态开始，认识三种块和转动记号，再比较雪橇锤与反手锤怎样移动侧面的一对块。', 'Start solved, learn the piece types and move notation, then compare how the Sledge and Hedge move a side-facing pair.') },
  'white-center': { last: 'small-trapezoid', note: t('先用两条白棱和一块三角块拼大梯形，再用剩下的一条白棱和两块三角块拼小梯形。对齐后合成白色六边形，再检查白棱的侧色顺序。', 'Build the large trapezoid from two white edges and one triangle. Use the remaining edge and two triangles for the small trapezoid. Join them to form the white hexagon, then check the side-color order.') },
  'white-triples': { last: 'white-triples', note: t('保留白色中心，配好两组白角，留下第三个空槽。', 'Keep the white center intact, build two white triples, and leave the third slot open.') },
  'side-centers': { last: 'orange-green', note: t('利用留出的空槽，拼好灰、橙、绿三个侧中心。', 'Use the open slot to finish the gray, orange, and green side centers.') },
  'last-white': { last: 'last-white', note: t('侧中心就位后，把最后一组白角送入空槽，补完整个白面。', 'With the side centers in place, insert the last white triple to finish the white face.') },
  'pair-formation': { last: 'pair-formation', note: t('白面完成后配顶层三对，做到两对在黄面、一对在侧面。', 'With white complete, make three top pairs: two on yellow and one sideways.') },
  'two-look': { last: 'cycle-clockwise', note: t('从顶层三对配齐开始，先翻齐黄面，再归位剩余三角块，完成八面复原。', 'Start with all three top pairs, orient the yellow face, and position the remaining triangles to solve all eight faces.') },
  'layer-by-layer': { last: 'center-triangles', note: t('从第一盘黄棱示范开始，依次复原底层、中层和顶层，最后归位三角块。', 'Start with the yellow-edge example, work through the bottom, middle, and top layers, then position the triangles.') },
} as const;

export function chapterOverviewStates(chapter: Chapter) {
  const goal = chapterGoals[chapter.id as keyof typeof chapterGoals];
  const first = chapter.lessons[0];
  const last = chapter.lessons.find(lesson => lesson.id === goal.last)!;
  const setup = lessonEnd(last);
  const sceneRot = chapter.id === 'white-center' || chapter.id === 'white-triples' ? whiteCenterView : first.view;
  const beforeFocus = chapter.id === 'white-center'
    ? anchorsInState(setup, whiteCenter)
    : lessonFocus(chapter.id, first);
  return {
    note: goal.note,
    before: { setup: first.setup, sceneRot, focus: {}, ftoFocusStickers: beforeFocus },
    after: { setup, sceneRot, focus: {}, ftoFocusStickers: lessonFocus(chapter.id, last) },
  };
}
