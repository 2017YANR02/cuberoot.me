import { describe, expect, it } from 'vitest';
import { ftoEifPieceMask, ftoEifStickerPermutation, ftoEifStickerState, isFtoEifSolved, parseFtoEifAlgorithm, type FtoEifStickerState } from '@cuberoot/shared/fto-notation';
import { EIF_TO_ENGINE_FACE } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import FtoCube from '@cuberoot/puzzle-render-core/engine/fto/FtoCube';
import { ftoDocument } from '@/app/[lang]/tutorial/fto-beginner/course-document';
import { normalizeFtoMoves, readStudioDocument } from '@/app/[lang]/tutorial/components/course-template/studio/studio-model';
import { algOf } from '@/app/[lang]/tutorial/components/course-template/lesson';
import { videoChapters } from '@/app/[lang]/tutorial/fto-beginner/video-cases';

const lessons = videoChapters.flatMap(chapter => chapter.lessons);
function getLesson(id: string) {
  const lesson = lessons.find(item => item.id === id);
  if (!lesson) throw new Error(`Missing FTO lesson ${id}`);
  return lesson;
}
function at(id: string, phaseCount = Infinity) {
  const { setup, phases } = getLesson(id);
  return [setup, ...phases.slice(0, phaseCount).map(phase => phase.alg)].join(' ');
}

const hexagon = [2, 3, 4, 6, 7, 8] as const;
function checkHexagon(state: FtoEifStickerState, face: 'b' | 'r' | 'l' | 'u') {
  for (const position of hexagon) expect(state[`${face}${position}`]).toBe(face);
}

const pairs = [
  ['f1', 'f2', 'e1', 'e2'], ['f5', 'f4', 'i5', 'i4'], ['f9', 'f7', 'd9', 'd7'],
] as const;

function pairPositions(alg: string) {
  const state = ftoEifStickerState(alg);
  return pairs.map(([upCorner, upTriangle, sideCorner, sideTriangle]) => {
    if (state[upCorner] !== 'f' && state[upTriangle] !== 'f') return 'up';
    if (state[sideCorner] !== 'f' && state[sideTriangle] !== 'f') return 'side';
    return 'open';
  });
}

describe('FTO video case states', () => {
  it('round-trips EIF states and consecutive stages as an editor draft', () => {
    const draft = readStudioDocument(JSON.parse(JSON.stringify(ftoDocument)), 'fto-beginner');
    expect(draft).toBeTruthy();
    for (const chapter of videoChapters.filter(chapter => chapter.id !== 'white-center')) {
      const sections = draft?.chapters.find(item => item.id === chapter.id)?.sections.slice(1);
      expect(sections).toHaveLength(chapter.lessons.length);
      for (const [index, lesson] of chapter.lessons.entries()) {
        const section = sections![index];
        expect(section.demo.setup).toBe(lesson.setup);
        expect(section.scenes.map(scene => scene.moves)).toEqual(lesson.phases.map(phase => phase.alg));
        expect(section.scenes.filter(scene => scene.stageTitle)).toHaveLength(lesson.phases.length > 1 ? lesson.phases.length : 0);
      }
    }
    expect(normalizeFtoMoves('Br Fo′ Rs')).toBe("Br Fo' Rs");
    expect(normalizeFtoMoves('Br invalid')).toBeUndefined();
  });

  it('observes the three piece types without turns and teaches B in the notation lesson', () => {
    const draft = readStudioDocument(JSON.parse(JSON.stringify(ftoDocument)), 'fto-beginner');
    const intro = draft?.chapters.find(chapter => chapter.id === 'intro');
    expect(intro?.sections.map(section => section.id)).toEqual(['overview', 'basics', 'face-turn', 'layers', 'flips']);
    const structure = intro?.sections.find(section => section.id === 'face-turn');
    expect(structure?.scenes.map(scene => [scene.ftoPieceFocus, scene.moves])).toEqual([
      ['edges', ''], ['corners', ''], ['centers', ''],
    ]);
    expect(intro?.sections.find(section => section.id === 'layers')?.scenes[0].moves).toBe("B B'");
  });

  it('matches the 42 physical pieces between EIF facelets and the 3D engine', () => {
    const cube = new FtoCube();
    try {
      const faces = ['U', 'F', 'R', 'L', 'D', 'Bl', 'Br', 'B'] as const;
      const counts = new Map<number, number>();
      for (const sticker of Object.values(ftoEifStickerPermutation(''))) {
        const mask = ftoEifPieceMask(sticker);
        const engineMask = faces.reduce((out, face, index) =>
          mask & (1 << index) ? out | (1 << EIF_TO_ENGINE_FACE[face]) : out, 0);
        counts.set(engineMask, (counts.get(engineMask) ?? 0) + 1);
      }
      expect(counts.size).toBe(42);
      for (const piece of cube.pieces.filter(piece => piece.stickerFaces.length)) {
        expect(counts.get(piece.homeCapMask)).toBe(piece.stickerFaces.length);
      }
    } finally {
      cube.dispose();
    }
  });

  it('starts each teaching chapter with a before/after comparison', () => {
    const ids = [...videoChapters.map(chapter => chapter.id), 'layer-by-layer'];
    for (const id of ids) {
      const overview = ftoDocument.chapters.find(chapter => chapter.id === id)?.sections[0];
      expect(overview?.kind, id).toBe('comparison');
      expect(overview?.demo.setup, id).not.toBe(overview?.after.setup);
    }
    const white = ftoDocument.chapters.find(chapter => chapter.id === 'white-center')!.sections[0];
    expect(white.after.ftoFocusStickers).toHaveLength(6);
    checkHexagon(ftoEifStickerState(white.after.setup), 'b');
    const finish = ftoDocument.chapters.find(chapter => chapter.id === 'two-look')!.sections[0];
    expect(isFtoEifSolved(finish.after.setup)).toBe(true);
  });

  it('uses legal move sequences in chronological order', () => {
    let previous = 0;
    for (const { id, sourceSeconds } of lessons) {
      expect(sourceSeconds).toBeGreaterThan(previous);
      previous = sourceSeconds!;
      expect(parseFtoEifAlgorithm(at(id)).invalid, id).toEqual([]);
    }
  });

  it('moves the white–red pair to white–blue, then adds the small trapezoid', () => {
    const paired = ftoEifStickerState(at('white-center', 1));
    expect([paired.u3, paired.u4, paired.b3]).toEqual(['b', 'b', 'b']);
    const large = ftoEifStickerState(at('white-center'));
    expect([large.b3, large.b4, large.b8, large.b6]).toEqual(['b', 'b', 'b', 'l']);
    expect(large).toEqual(ftoEifStickerState(at('build-small-trapezoid', 0)));
    checkHexagon(ftoEifStickerState(at('small-trapezoid')), 'b');
    checkHexagon(ftoEifStickerState(at('small-trapezoid-offset')), 'b');
  });

  it('provides two independent examples for each of the four white-center steps', () => {
    const draft = readStudioDocument(JSON.parse(JSON.stringify(ftoDocument)), 'fto-beginner')!;
    const chapter = draft.chapters.find(chapter => chapter.id === 'white-center')!;
    expect(chapter.sections.map(section => section.id)).toEqual([
      'overview', 'demo', 'large-trapezoid', 'build-small-trapezoid', 'small-trapezoid',
    ]);
    const steps = chapter.sections.slice(1).map(({ demo, scenes }) => {
      const second = scenes.findIndex(scene => scene.setup !== undefined);
      expect(second).toBeGreaterThan(0);
      expect(scenes.filter(scene => scene.setup !== undefined)).toHaveLength(1);
      expect(scenes[0].stageTitle?.label.zh).toMatch(/^例 1 /);
      expect(scenes[second].stageTitle?.label.zh).toMatch(/^例 2 /);
      return [
        { setup: demo.setup, phases: scenes.slice(0, second) },
        { setup: scenes[second].setup!, phases: scenes.slice(second) },
      ];
    });
    let previousEnd: string | undefined;
    for (const examples of steps) {
      expect(examples).toHaveLength(2);
      expect(ftoEifStickerState(examples[0].setup)).not.toEqual(ftoEifStickerState(examples[1].setup));
      if (previousEnd) expect(ftoEifStickerPermutation(previousEnd)).toEqual(ftoEifStickerPermutation(examples[0].setup));
      const ends = examples.map(example => [example.setup, ...example.phases.map(phase => algOf(phase.moves))].join(' '));
      expect(ftoEifStickerState(ends[0])).toEqual(ftoEifStickerState(ends[1]));
      previousEnd = ends[0];
    }
    const large = ftoEifStickerPermutation(at('white-center'));
    for (const example of steps[2]) {
      let state = example.setup;
      for (const phase of example.phases) {
        for (const position of ['b3', 'b4', 'b8'] as const) {
          expect(ftoEifStickerPermutation(state)[position]).toBe(large[position]);
        }
        state += ' ' + algOf(phase.moves);
      }
      const paired = ftoEifStickerState(state);
      expect([paired.u2, paired.u3, paired.u6]).toEqual(['b', 'b', 'b']);
    }
  });

  it('completes the two example white triples and preserves the work gap', () => {
    const end = ftoEifStickerState(at('white-triples'));
    expect([end.b9, end.e4, end.i2, end.b5, end.d4, end.i7]).toEqual(['b', 'e', 'i', 'b', 'd', 'i']);
    expect(end.b1).not.toBe('b');
  });

  it.each([
    'orange-green', 'orange-green-reverse', 'triangle-misaligned',
    'pair-and-triangle-reversed', 'small-trapezoid-locked', 'center-color-order',
  ])('%s ends with all four centers complete and the last white slot free', id => {
    const end = ftoEifStickerState(at(id));
    for (const face of ['b', 'r', 'l', 'u'] as const) checkHexagon(end, face);
    expect(end.b9).not.toBe('b');
  });

  it('continues from the right insertion into a board with two pairs', () => {
    const end = ftoEifStickerState(at('last-white'));
    expect([end.b1, end.b5, end.b9]).toEqual(['b', 'b', 'b']);
    expect(end).toEqual(ftoEifStickerState(at('pair-formation', 0)));
  });

  it.each([
    ['pair-formation', 2], ['one-pair', 1], ['zero-pairs', 0],
  ] as const)('%s starts with %i pairs and reaches two up and one sideways', (id, count) => {
    expect(pairPositions(at(id, 0)).filter(position => position !== 'open')).toHaveLength(count);
    expect(pairPositions(at(id)).sort()).toEqual(['side', 'up', 'up']);
  });

  it('demonstrates a real one-flip trap and both paths out', () => {
    const stuck = at('avoid-one-flip', 1);
    expect(ftoEifStickerState(stuck)).toEqual(ftoEifStickerState(at('recover-one-flip', 0)));
    expect(pairPositions(stuck)).toEqual(['up', 'up', 'open']);
    for (const turn of ['F', "F'"]) expect(pairPositions(stuck + ' ' + turn)).toContain('open');
    expect(pairPositions(at('avoid-one-flip')).sort()).toEqual(['side', 'up', 'up']);
    expect(pairPositions(at('recover-one-flip')).sort()).toEqual(['side', 'up', 'up']);
  });

  it.each(['two-look', 'orient-hedge', 'orient-both'])('%s leaves a uniform yellow face', id => {
    const end = ftoEifStickerState(at(id));
    expect(Object.entries(end).filter(([pos]) => pos.startsWith('f')).map(([, color]) => color)).toEqual(Array(9).fill('f'));
  });

  it.each(['triangle-skip', 'swap-triangles', 'cycle-clockwise', 'cycle-counterclockwise'])('%s finishes all eight faces', id => {
    expect(isFtoEifSolved(at(id))).toBe(true);
  });
});
