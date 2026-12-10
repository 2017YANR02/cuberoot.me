import { describe, expect, it } from 'vitest';
import { ftoEifStickerState, isFtoEifSolved, parseFtoEifAlgorithm, type FtoEifStickerState } from '@cuberoot/shared/fto-notation';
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
    expect(large).toEqual(ftoEifStickerState(at('small-trapezoid', 0)));
    checkHexagon(ftoEifStickerState(at('small-trapezoid')), 'b');
    checkHexagon(ftoEifStickerState(at('small-trapezoid-offset')), 'b');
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
