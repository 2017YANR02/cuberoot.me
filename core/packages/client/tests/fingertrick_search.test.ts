import { expect, it } from 'vitest';
import { findPlans, optionsFor, readMoves, sampleAlg, type Start } from '@/app/[lang]/sim/fingertricks/search';
import { libraryLocks, link, params } from '@/app/[lang]/sim/fingertricks/plans';
import { matchPosition, at, middle } from '@/app/[lang]/sim/fingertricks/sequence';
import { moves } from '@/app/[lang]/sim/hand/cameraPlan';

const auto: Start = { L: 'auto', R: 'auto' };

it('ranks distinct strokes and keeps the signed turns and carried wrists', () => {
  const input = readMoves(sampleAlg);
  const plans = findPlans(input, auto);
  expect(plans).toHaveLength(8);
  expect(new Set(plans.map(plan => plan.steps.map(step => step.code).join())).size).toBe(8);
  expect(plans.every((plan, i) => !i || plans[i - 1].score <= plan.score)).toBe(true);
  const best = plans[0];
  expect(best.steps.map(step => step.take.move).join(' ')).toBe(sampleAlg);
  expect(best.steps[0].after.R).toBe('up');
  expect(best.steps[1].entry.R).toBe('up');
  expect(best.steps[2].after.R).toBe('home');
  expect(best.steps[3].lanes).toEqual(['LI']);
  expect(best.changes).toBe(0);
});

it('pins the actual driver of one turn and searches the rest again', () => {
  const input = readMoves(sampleAlg);
  const locked = findPlans(input, auto, { 1: 'LIp', 9: 'RT' });
  expect(locked.length).toBeGreaterThan(1);
  for (const plan of locked) {
    expect(plan.steps[1].take.push).toBe(true);
    expect(plan.steps[9].take.mark).toEqual({ finger: 'thumb' });
  }
  expect(findPlans(input, auto, { 1: 'RW' })).toEqual([]);
  const first = findPlans(input, auto)[0];
  const pos = matchPosition(first, locked[0], middle(first, 9));
  expect(at(locked[0], pos).turn).toBeCloseTo(.5);
  expect(matchPosition(first, locked[0], 9)).toEqual(9);
});

it('honors explicit starting grips, pushes and direction, including wide and repeated moves', () => {
  const input = readMoves("↓R U'p (R U R' U')2 u2' x");
  expect(input).toHaveLength(12);
  const plan = findPlans(input, { L: 'up', R: 'home' })[0];
  expect(plan.start).toEqual({ L: 'up', R: 'down' });
  expect(plan.steps[1].code).toBe('RIp');
  expect(plan.steps[10].take.move).toBe("Uw2'");
  expect(plan.steps[10].take.quarters).toBe(2);
  expect(plan.steps[10].take.dir).toBe(-1);
  expect(plan.steps[11].lanes).toEqual(['LW', 'RW']);
  for (const invalid of ['', 'R nonsense', '(R U)99999999', 'F (U', 'U3', 'Rp']) expect(() => readMoves(invalid)).toThrow();
});

it('offers at least one stroke for every three-layer turn', () => {
  for (const move of moves) {
    const [input] = readMoves(move);
    expect(input.move).toBe(move);
    const strokes = optionsFor(input, { L: 'home', R: 'home' });
    expect(strokes.length, move).toBeGreaterThan(0);
    for (const stroke of strokes) expect(stroke.lanes.length, move).toBeGreaterThan(0);
  }
});

it('keeps simulator annotations when sharing a search and rejects unsupported combinations', () => {
  const pins = libraryLocks("U F'", "<s>U</s> <em>F'</em>");
  expect(pins).toEqual({ 0: 'RM', 1: 'RT' });
  const encoded = new URLSearchParams(link({ pins, step: 1.6 }));
  expect(params.pins.parse(encoded.get('pins')!)).toEqual(pins);
  expect(encoded.get('step')).toBe('1.6');
  expect(link({ pins: {} })).toBe('');
  expect(() => libraryLocks('U', '<s><u>U</u></s>')).toThrow();
});
