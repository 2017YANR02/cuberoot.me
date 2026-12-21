import { describe, expect, it } from 'vitest';
import { applySequence, formatMoves, invertSequence, parseMoves, solvedCubie } from '@cuberoot/puzzle-solvers/kociemba/cube';
import { rotateMovesToFrame, Y_ROT_LABEL } from '@cuberoot/shared/timer/scramble-variants';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import practice from '@/app/[lang]/tutorial/f2l/data/practice-algs.json';
import { blueScramble, drills, readDrill } from '@/app/[lang]/dev/solvers/xcross-ranking/drills';
import { bottoms, complete, cornerBase, cross as crossEdges, filled, position, slots, slotsHome, stateAfter } from '@/app/[lang]/dev/solvers/xcross-ranking/geometry';
import { turnSlots } from '@/app/[lang]/dev/solvers/xcross-ranking/holding';
import { insertions, pairStage, pieces, relay, remaining, standardCase, tryInsertion } from '@/app/[lang]/f2l-lookahead/pairs';
import { byHand, comparison, example, isIntegrated, observation, pivot, pivotPieces, trackingOptions } from '@/app/[lang]/f2l-lookahead/plans';
import { compareStops, pivotStops, relayStops, relayTurn, trackStops } from '@/app/[lang]/f2l-lookahead/teaching';

describe('F2L lookahead', () => {
  it('checks the four top turns at the recorded checkpoint', () => {
    const q = pivot(example('pivot'))!;
    expect(q.gap).toBe(8);
    expect(q.choices.map(c => c.ready.length)).toEqual([0, 2, 1, 0]);
    expect(q.best).toEqual([1]);
    expect(new Set(pivotPieces(q))).toEqual(new Set(q.choices[1].ready.flatMap(pieces)));
    expect(q.choices.every(c => c.legal && slotsHome(c.end).length === 1)).toBe(true);
  });

  it('distinguishes a pair in another slot from a top pair on the red cross', () => {
    const { cross, pos } = example('track');
    expect(pos.bottom).toBe('R');
    expect(complete(cross.states.at(-1)!, 0)).toBe(true);
    expect(slots.map(s => pairStage(cross.states.at(-1)!, s))).toEqual(['top', 'foreign', 'foreign', 'paired']);
  });

  it('checks the exact two four-move choices and finishes from the chosen branch', () => {
    const { pos } = example('relay');
    const one = relay(pos.start, 3, slots[0], slots[1])!;
    expect(one.choices.map(c => formatMoves(c.moves)).sort()).toEqual(["R' F R F'", "U R U' R'"]);
    const two = relay(one.choices[one.best[0]].end, 3, slots[1])!;
    expect(two.choices.map(c => formatMoves(c.moves)).sort()).toEqual(["L F' L' F", "U' L' U L"]);
    const three = relay(two.choices[two.best[0]].end, 3)!;
    expect(remaining(three.choices[0].end)).toHaveLength(0);
  });

  it('checks personal insertions against the actual round, including losses and move budget', () => {
    const { pos } = example('relay');
    const a = "U R U' R'";
    const result = tryInsertion(pos.start, slots[0], a, 4);
    expect(result).toMatchObject({ slot: slots[0], end: applySequence(pos.start, parseMoves(a)) });
    expect(tryInsertion(pos.start, slots[0], a + " U U'", 4)).toEqual({ error: 'budget', length: 6 });
    expect(tryInsertion(pos.start, slots[0], 'R', 4)).toEqual({ error: 'cross' });
    expect(tryInsertion(pos.start, slots[0], 'U', 4)).toEqual({ error: 'slot' });
    expect(tryInsertion(pos.start, slots[0], 'R ???', 4)).toEqual({ error: 'syntax' });
    const start = applySequence(pos.start, parseMoves(a));
    expect(tryInsertion(start, slots[1], "R U R'", 7)).toMatchObject({ error: 'lost', lost: slots[0] });
  });

  it('offers a real two-move trade-off and respects a smaller allowance', () => {
    const s = example('relay').pos.start;
    const extra = relay(s, 3, undefined, undefined, 'extra')!;
    expect([extra.current.name, extra.next!.name]).toEqual(['FL', 'BR']);
    expect(extra.choices.map(x => [x.moves.length, pairStage(x.end, extra.next!)])).toEqual([[4, 'top'], [6, 'paired']]);
    const short = relay(s, 1, extra.current, extra.next)!;
    expect(short.choices.every(x => x.moves.length <= 5 && pairStage(x.end, extra.next!) !== 'paired')).toBe(true);
    expect(relay(s, 0, undefined, undefined, 'extra')).toBeUndefined();
    const even = relay(s, 0, undefined, undefined, 'same')!;
    expect(even.choices.map(x => x.moves.length)).toEqual([4, 4]);
  });

  it('classifies the two eight-move routes by first cross completion', () => {
    const { left, right } = comparison(example('compare'))!;
    expect([left.crossAt, left.moves.length, right!.crossAt, right!.moves.length]).toEqual([5, 8, 8, 8]);
    expect([left, right!].map(isIntegrated)).toEqual([false, true]);
  });

  it('recognises every standard case under a different U adjustment in all four slots', () => {
    for (const [yaw, frame] of Y_ROT_LABEL.entries()) {
      const x = turnSlots([slots[0]], yaw)[0];
      for (const [i, item] of practice.cases.entries()) {
        const setup = rotateMovesToFrame(normalizeWcaScramble(item.setup)!, frame);
        const state = stateAfter(setup + ' ' + ['', 'U', 'U2', "U'"][i % 4]);
        expect(standardCase(state, x), item.name + ' ' + frame).toBe(item.name);
      }
    }
  });

  it.each(slots)('covers all 384 placements of the $name pair with a solved cross', slot => {
    // 8 positions × 3 twists for the corner. The cross leaves 8 positions
    // × 2 flips for the edge. Balance parity and orientation on spare U pieces.
    const corner = slot.corner - cornerBase, edge = slot.edge;
    let standard = 0, foreign = 0;
    for (let c = 0; c < 24; c++) for (let e = 0; e < 24; e++) {
      const cp = Math.floor(c / 3), ep = Math.floor(e / 2);
      if (crossEdges.includes(ep)) continue;
      const s = solvedCubie();
      const [a, b] = [0, 1, 2, 3].filter(index => index !== ep);
      [s.cp[corner], s.cp[cp]] = [cp, corner];
      [s.ep[edge], s.ep[ep]] = [ep, edge];
      if ((corner !== cp) !== (edge !== ep)) [s.ep[a], s.ep[b]] = [b, a];
      s.co[cp] = c % 3;
      s.co[cp ? 0 : 1] = (3 - s.co[cp]) % 3;
      s.eo[ep] = s.eo[a] = e % 2;
      if (filled(s, slot)) {
        expect(insertions(s, slot)).toHaveLength(0);
        continue;
      }
      const isStandard = pairStage(s, slot) !== 'foreign';
      if (isStandard) standard++; else foreign++;
      expect(!!standardCase(s, slot)).toBe(isStandard);
      const path = insertions(s, slot)[0];
      expect(path, `corner ${c}, edge ${e}`).toBeDefined();
      const end = applySequence(s, path.moves);
      expect(complete(end, 0) && [...slotsHome(s), slot].every(x => filled(end, x))).toBe(true);
    }
    expect([standard, foreign]).toEqual([149, 234]);
  });

  it('aligns every walkthrough with its replay and counts simultaneous movement once', () => {
    const t = (zh: string) => zh;
    const initial = example('pivot');
    const q = pivot(initial)!;
    const { cross, pos } = example('track');
    const { options } = trackingOptions(cross);
    const turnCounts = options.map(x => x.turns.length);
    expect(turnCounts[0]).toBe(4);
    expect(options.some(x => x.corner.length + x.edge.length > x.turns.length)).toBe(true);
    const start = example('relay').pos.start;
    const first = relay(start, 0, slots[0], slots[1])!;
    expect(first.choices.every(path => path.moves.length === first.min)).toBe(true);
    const lost = first.choices.find(path => pairStage(path.end, first.next!) !== 'paired')!;
    const critical = relayTurn(start, lost, first.next!, t);
    expect(critical.text).toContain('拆开');
    const duel = example('compare');
    const { left, right } = comparison(duel)!;
    const sets = [
      { points: pivotStops(initial.pos, q, q.targets[0], t), end: q.plan.moves.length },
      { points: trackStops(pos, cross, slots[0], t), end: cross.moves.length },
      { points: relayStops(start, first, 0, t), end: first.choices[0].moves.length },
      { points: compareStops(duel.pos, left, right!, t), end: Math.max(left.moves.length, right!.moves.length) },
    ];
    expect(sets.map(x => x.points.length)).toEqual([3, 3, 3, 4]);
    for (const { points, end } of sets) {
      for (const { from = 0, at, watch } of points) {
        expect(from >= 0 && from <= at && at <= end && watch.length > 0).toBe(true);
      }
    }
  });

  it('locates the actual half turn, keyholes and block in existing Cross Lab exercises', () => {
    for (const [id, title, length] of [['split', '把 F2 换成 F U2 F', 3], ['key', '角已好，借位补棱', 5],
      ['key2', '棱已好，借位补角', 5], ['pillar', '先让角和十字棱连成柱块', 0]] as const) {
      const { pos, guide, shortest } = readDrill(drills.find(x => x.id === id)!).lesson;
      const step = compareStops(pos, shortest, guide, zh => zh).find(x => x.title === title)!;
      expect(step, id).toBeDefined();
      expect(step.at - (step.from ?? step.at)).toBe(length);
      expect(step.at).toBeLessThanOrEqual(guide.moves.length);
    }
  });

  it('compares two keyholes from the same cross instead of appending another slot', () => {
    for (const id of ['key', 'key2']) {
      const { pos, guide: cross } = readDrill(drills.find(x => x.id === id)!).lesson;
      const { left, right } = comparison({ pos, cross, personal: true, alternatives: [], combined: [] })!;
      expect(left.moves).toEqual(cross.moves);
      expect(right!.moves).not.toEqual(left.moves);
      for (const plan of [left, right!]) {
        expect(plan.moves).toHaveLength(5);
        expect(plan.keyholes).toHaveLength(1);
        expect(slotsHome(plan.states.at(-1)!)).toEqual(cross.targets);
      }
    }
  });

  it('respects a personal plan and compares two insertions without inventing an XC on a solved cross', () => {
    const supplied = { ...example('compare'), example: undefined, personal: true };
    const plans = comparison(supplied)!;
    expect(plans.left.moves.slice(0, supplied.cross.moves.length)).toEqual(supplied.cross.moves);
    const pos = position("R U R'", 'Y');
    const existing = { pos, cross: byHand(pos), alternatives: [], combined: [] };
    expect(existing.cross.moves).toHaveLength(0);
    expect(pivot(existing)?.plan.moves.length).toBeGreaterThan(0);
    const { left, right } = comparison(existing)!;
    expect([left, right!].map(isIntegrated)).toEqual([false, false]);
    expect([left, right!].every(x => x.crossAt === 0 && slotsHome(x.states.at(-1)!).length === 4)).toBe(true);
  });

  it('preserves the actual cross and prior slots on both good and bad branches for six bottoms', () => {
    for (const bottom of bottoms) {
      const pos = position(blueScramble, bottom);
      const cross = byHand(pos);
      let start = cross.states.at(-1)!;
      const q = pivot({ pos, cross, alternatives: [], combined: [] })!;
      expect(q.choices[0].end).toEqual(start);
      for (const slot of remaining(start)) expect(!!insertions(start, slot)[0]).toBe(true);
      for (let n = 0; remaining(start).length && n < 4; n++) {
        const round = relay(start, 3)!;
        for (const route of round.choices) {
          expect(complete(route.end, 0)).toBe(true);
          expect(applySequence(route.end, invertSequence(route.moves))).toEqual(start);
          expect([...slotsHome(start), round.current].every(x => filled(route.end, x))).toBe(true);
          expect(route.moves.length <= round.min + 3).toBe(true);
        }
        start = round.choices.at(-1)!.end;
      }
      expect(slotsHome(start)).toHaveLength(4);
    }
  });
  it('does not invent a cross on an already complete F2L', () => {
    const pos = position("R R'", 'W');
    const course = { pos, cross: byHand(pos), alternatives: [], combined: [] };
    expect(observation(course).moves).toEqual([]);
    expect(pivot(course)).toBeUndefined();
    expect(comparison(course)).toBeUndefined();
    expect(relay(pos.start, 3)).toBeUndefined();
  });
});
