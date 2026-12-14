import { expect, it, vi } from 'vitest';
import { findPlans, optionsFor, readMoves, sampleAlg, type Start } from '@/app/[lang]/sim/fingertricks/search';
import { libraryLocks, link, loadSaved, params } from '@/app/[lang]/sim/fingertricks/plans';
import { events, eventPosition } from '@/app/[lang]/sim/fingertricks/events';
import { editGrip } from '@/app/[lang]/sim/fingertricks/regrips';
import { matchPosition, at, middle, duration } from '@/app/[lang]/sim/fingertricks/sequence';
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

it('keeps the raised wrist through a bottom push and its mirror', () => {
  const best = findPlans(readMoves("R' U R U R' U2' R U R D R' U2 R D' R'"), auto)[0];
  expect(best.changes).toBe(0);
  expect(best.steps[13]).toMatchObject({
    code: 'LRp', driver: { style: 'lowerPush', hand: 'L', finger: 'ring' },
    entry: { L: 'home', R: 'up' }, after: { L: 'home', R: 'up' },
  });
  expect(best.end).toEqual({ L: 'home', R: 'home' });
  const home = { L: 'home', R: 'home' } as const;
  const mirror = findPlans(readMoves("L' D L"), home)[0];
  expect(mirror.changes).toBe(0);
  expect(mirror.steps[1]).toMatchObject({ code: 'RRp', entry: { L: 'up', R: 'home' } });
  // Pinning the ordinary right ring stroke still requires the right wrist to reseat.
  expect(findPlans(readMoves("R D' R'"), home, { 1: 'RR' })[0].steps[1].changes).toEqual(['R']);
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
  expect(plan.steps[10].notation).toBe("u2'");
  expect(findPlans(readMoves("r' Rw' Lw Uw Fw2 Dw Bw'"), auto)[0].steps.map(s => s.notation))
    .toEqual(["r'", "r'", "l", "u", "f2", "d", "b'"]);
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

it('shares independent regrips and seeks them without adding turns or moving pins', () => {
  const input = readMoves("R U R' U'");
  const home = { L: 'home', R: 'home' } as const;
  const rg = editGrip(editGrip({}, 2, 'R', 'home'), 2, 'L', 'up');
  const encoded = new URLSearchParams(link({ rg, pins: { 2: 'RW' } }));
  expect(params.rg.parse(encoded.get('rg')!)).toEqual(rg);
  expect(params.rg.parse('3R0.3R1')).toBeNull();
  const plan = findPlans(input, home, { 2: 'RW' }, rg)[0];
  expect(plan.steps.map(step => step.notation)).toEqual(["R", "U", "R'", "U'"]);
  const columns = events(plan).filter(column => column.index === 2);
  expect(columns.map(column => column.side)).toEqual(['L', 'R', undefined]);
  expect(columns[0].to).toEqual({ L: 'up', R: 'up' });
  expect(columns[1].from).toEqual(columns[0].to);
  expect(columns[1].to).toEqual(columns[2].from);
  expect(columns.reduce((sum, column) => sum + column.ms, 0)).toBe(duration(plan.steps[2]));
  for (const column of columns) {
    const frame = at(plan, eventPosition(column));
    expect(frame.index).toBe(2);
    expect(frame.fraction).toBeGreaterThan(column.start);
    expect(frame.fraction).toBeLessThan(column.end);
    expect(frame.turn).toBeCloseTo(column.side ? 0 : .5);
  }
});

it('replans a removed automatic regrip and refuses a conflicting locked stroke', () => {
  const input = readMoves("R D' R'");
  const home = { L: 'home', R: 'home' } as const;
  const rg = editGrip({}, 1, 'R', 'hold');
  expect(findPlans(input, home, { 1: 'RR' }, rg)).toEqual([]);
  expect(findPlans(input, home, {}, rg)[0].steps[1].changes).toEqual([]);
  expect(editGrip(rg, 1, 'R')).toEqual({});
});

it('restores grip edits and accepts saved plans from before the timeline editor', () => {
  const old = { alg: "R U R'", left: 'auto', right: 'home', pins: {}, pick: 1, step: 0 };
  const current = { ...old, rg: { 2: { R: 'home' } }, step: 2.1765 };
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify([old, current]) });
  try {
    expect(loadSaved()).toEqual([{ ...old, rg: {} }, current]);
  } finally {
    vi.unstubAllGlobals();
  }
});
