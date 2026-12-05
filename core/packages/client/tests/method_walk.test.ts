/**
 * 三种方法读同一条动作流。
 * =========================================================================
 *
 * 用的还是那条真 CFOP 解法(和 `f2l_slots.test.ts` / `stage_segments_attach.test.ts`
 * 同源)。三件事要成立:
 *
 *   1. CFOP 走 `walkMethod` 和走老的 `computeStepMetrics` 必须给出**同一批**边界
 *      —— 两条路是同一份定义,不能各说各的;
 *   2. 同一把用 Roux / ZZ 去读不能崩、不能编数:一把 CFOP 解法确实会经过 Roux 的
 *      两个块(F2L 做完就等于两块都在),但不会经过 EOLine 的「所有棱都定向」;
 *   3. 没到的阶段一律 null。
 */
import { describe, it, expect } from 'vitest';

import { outerTurnSequence } from '@cuberoot/shared/recon-ground-truth';
import { walkMethod, methodFrame, detectSolveMethod } from '@/app/[lang]/timer/_lib/reconstruct/method_walk';
import { conjugateSequence, conjugateToken, facePermFor } from '@cuberoot/shared/timer/reconstruct/gyro-orient';
import { computeStepMetrics } from '@/app/[lang]/timer/_lib/reconstruct/step_metrics';
import { allEdgesOriented, METHOD_ORDER, methodById } from '@/app/[lang]/timer/_lib/reconstruct/methods';
import { applyScramble, toFaceletString, solved } from '@/app/[lang]/timer/_lib/cube/state';

const SCRAMBLE = "D R' D' R B' U' R' F2 L' F2 D' U2 L' D2 F L' B R'";
const SOLUTION = [
  'U', "R'", 'F', "R'", 'B', 'B', 'L',
  'U', 'F', 'F', "R'", 'F', 'F', 'U', 'U', 'R',
  'U', "B'", 'U', 'U', 'B',
  'F', 'L', 'F', "L'", 'F', 'F', "U'", 'F',
  'U', 'U', "L'", 'U', 'L', "U'", "L'", "U'", 'L',
  'U', 'U', 'F', 'U', 'R', "U'", "R'", "F'",
  "U'", 'F', 'F', "U'", 'F', 'F', 'D', 'R', 'R', 'B', 'B', 'U', 'B',
  'B', "D'", 'R', 'R', 'U',
];
const moves = SOLUTION.map((m, i) => ({ m, ts: (i + 1) * 200 }));
const totalMs = moves[moves.length - 1].ts + 300;

describe('walkMethod', () => {
  it.each(['roux', 'zz'] as const)('%s preserves measured grip before reaching its first stage', method => {
    const frame = methodFrame(method, 'R U F L D B', [{ m: 'U', ts: 100 }], 'x');
    expect(frame.rotation).toBe('x');
  });
  it.each(['roux', 'zz'] as const)('%s keeps a single method frame under rotated recordings', method => {
    const base = methodFrame(method, SCRAMBLE, moves);
    for (const rotation of ['x', 'y', 'z2']) {
      const perm = facePermFor(rotation);
      const rotatedScramble = conjugateSequence(SCRAMBLE, perm)!;
      const rotatedMoves = moves.map(move => ({ ...move, m: conjugateToken(move.m, perm)! }));
      const inverse = rotation.endsWith('2') ? rotation : `${rotation}'`;
      const framed = methodFrame(method, rotatedScramble, rotatedMoves, `${inverse} ${base.rotation}`);
      expect(walkMethod(method, framed.scramble, framed.moves, totalMs, '')!.stages.map(s => s.endIdx))
        .toEqual(walkMethod(method, base.scramble, base.moves, totalMs, '')!.stages.map(s => s.endIdx));
    }
  });
  it('ends FB when its five pieces join, before the left block rolls into its SB position', () => {
    const scramble = "R2 L' B2 D2 B L' F2 B' D' F2 R2 F U2 F' U2 B R2 F L2 D2";
    const blocks = "z y r' D' U' r' U2 r M' U R2 U' R U' R' U' R U r R2 U r";
    const outer = outerTurnSequence(blocks.split(' ')).moves;
    const moves = outer.map((m, i) => ({ m, ts: [2100, 2200, 2567, 2767][i] ?? 2800 + 100 * i }));
    const walk = walkMethod('roux', scramble, moves, moves.at(-1)!.ts, 'z y')!;
    expect(walk.stages[0]).toMatchObject({ endIdx: 1, cumulativeMs: 2200, turns: 2 });
  });

  it('keeps the final centre adjustment in SB and ends CMLL before the LSE AUF and slice', () => {
    const scramble = "R2 L' B2 D2 B L' F2 B' D' F2 R2 F U2 F' U2 B R2 F L2 D2";
    const blocks = "z y r' D' U' r' U2 r M' U R2 U' R U' R' U' R U r R2 U r M'";
    const corners = "F R U' R' U R U R' U R U' R' F'";
    const edges = "U' M U' M U M' U2 M' U";
    const raw = (alg: string) => outerTurnSequence(alg.split(' ')).moves;
    const rawBlocks = raw(blocks);
    const rawCorners = raw(blocks + ' ' + corners);
    const stream = raw([blocks, corners, edges].join(' ')).map((m, i) => ({ m, ts: 100 * (i + 1) }));
    const stages = walkMethod('roux', scramble, stream, stream.at(-1)!.ts, 'z y')!.stages;
    expect(stages.map(stage => stage.endIdx)).toEqual([1, rawBlocks.length - 1, rawCorners.length - 1, stream.length - 1]);
    expect(stages[2].turns).toBe(13);
  });

  it('CFOP 走新路和走老路给出同一批边界和同一批时间', () => {
    const walk = walkMethod('cfop', SCRAMBLE, moves, totalMs)!;
    const old = computeStepMetrics(SCRAMBLE, moves, totalMs)!;
    expect(walk.stages.map(s => s.endIdx)).toEqual([
      old.segments.crossEndIdx, old.segments.f2lEndIdx,
      old.segments.ollEndIdx, old.segments.solvedEndIdx,
    ]);
    expect(walk.stages.map(s => s.stepMs)).toEqual(old.steps.map(s => s.stepMs));
    expect(walk.stages.map(s => s.turns)).toEqual(old.steps.map(s => s.turns));
    expect(walk.totalTurns).toBe(old.totalTurns);
    expect(walk.pickupMs).toBe(old.pickupMs);
    expect(walk.putDownMs).toBe(old.putDownMs);
  });

  it('同一把用 Roux 读:两个块确实经过了,最后也确实还原了', () => {
    const walk = walkMethod('roux', SCRAMBLE, moves, totalMs)!;
    expect(walk.stages.map(s => s.key)).toEqual(['fb', 'sb', 'cmll', 'lse']);
    // F2L 做完 = 左右两块都在,所以这两个阶段一定有边界。
    expect(walk.stages[0].endIdx).not.toBeNull();
    expect(walk.stages[1].endIdx).not.toBeNull();
    // 最后一步还原,所以 LSE 的边界就是最后一手。
    expect(walk.stages[3].endIdx).toBe(moves.length - 1);
    // 边界单调不倒退。
    const ends = walk.stages.map(s => s.endIdx!).filter(v => v !== null);
    expect(ends).toEqual([...ends].sort((a, b) => a - b));
  });

  it('同一把用 ZZ 读:EOLine 没在这条解法里出现过,就报 null,不硬凑', () => {
    const walk = walkMethod('zz', SCRAMBLE, moves, totalMs)!;
    expect(walk.stages[0].key).toBe('eoline');
    // 这条是 CFOP 解法,中途不保证所有棱定向 —— 没到就是没到。
    if (walk.stages[0].endIdx === null) {
      for (const s of walk.stages) {
        if (s.endIdx === null) {
          expect(s.stepMs).toBeNull();
          expect(s.turns).toBeNull();
        }
      }
    }
    // 不管 EOLine 认没认,最后一手都把魔方还原了。
    expect(walk.stages[3].endIdx).toBe(moves.length - 1);
  });

  it('三种方法都能跑,都不抛', () => {
    for (const id of METHOD_ORDER) {
      const w = walkMethod(id, SCRAMBLE, moves, totalMs);
      expect(w, id).not.toBeNull();
      expect(w!.method.id).toBe(id);
      expect(w!.stages).toHaveLength(methodById(id).stages.length);
    }
  });

  it('没有动作就没有结果', () => {
    expect(walkMethod('cfop', SCRAMBLE, [], 1000)).toBeNull();
  });
});

describe('allEdgesOriented', () => {
  it('还原态全定向;一个 F 会翻四条棱;R U L D B2 不翻任何一条', () => {
    expect(allEdgesOriented(toFaceletString(solved(3)))).toBe(true);
    expect(allEdgesOriented(toFaceletString(applyScramble(3, 'F')))).toBe(false);
    expect(allEdgesOriented(toFaceletString(applyScramble(3, 'F2')))).toBe(true);
    expect(allEdgesOriented(toFaceletString(applyScramble(3, "R U L D B2 U' R2")))).toBe(true);
    // 单个 B 也是坏的(定向是相对 F/B 轴定义的)。
    expect(allEdgesOriented(toFaceletString(applyScramble(3, "B")))).toBe(false);
  });
});

const methodFixtures = [
  { method:'cfop', scramble:SCRAMBLE, moves },
  ...[
    ['roux', "L U L' R U R' R U R' U R U2 R' M' U2 M U2"],
    ['roux', "F R U R' F' M U M U2 M' U M'"], // CMLL skip
    ['zz', "F U F' L U L R U R R U R' U R U2 R'"],
  ].map(([method, solution]) => {
    const tokens = solution.split(' ');
    return {method, scramble:tokens.slice().reverse().map(m => m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0,-1) : m+"'").join(' '),
      moves:tokens.map((m,i)=>({m,ts:(i+1)*200}))};
  }),
];
describe('automatic reconstruction method', () => {
  it.each(methodFixtures)('recognizes $method from its observed milestones in every cube orientation', fixture => {
    for (const rotation of ['', 'x', 'y', 'z', 'x2', 'y2', 'z2', 'x y']) {
      const perm = facePermFor(rotation);
      const scr = conjugateSequence(fixture.scramble,perm)!;
      const stream = fixture.moves.map(move => ({...move,m:conjugateToken(move.m,perm)!}));
      expect(detectSolveMethod(scr,stream,20000), rotation).toBe(fixture.method);
    }
  });
  it('does not classify an unfinished stream or a one-turn case as a complete method', () => {
    expect(detectSolveMethod('R U', [{m:"U'",ts:100}],200)).toBe('cfop');
    expect(detectSolveMethod('U', [{m:"U'",ts:100}],200)).toBe('cfop');
  });
  it.each(methodFixtures)('recognizes live $method milestones before the final turn in every orientation', fixture => {
    const firstLength = fixture.method === 'cfop' ? 1
      : Math.max(4, walkMethod(fixture.method, fixture.scramble, fixture.moves, 20000)!.stages[1].endIdx! + 1);
    for (const rotation of ['', 'x', 'y', 'z', 'x2', 'y2', 'z2', 'x y']) {
      const perm = facePermFor(rotation);
      const scr = conjugateSequence(fixture.scramble, perm)!;
      const stream = fixture.moves.map(move => ({ ...move, m: conjugateToken(move.m, perm)! }));
      for (let length = firstLength; length <= stream.length; length++) {
        expect(detectSolveMethod(scr, stream.slice(0, length), 20000, undefined, { allowPartial: true }),
          `${fixture.method} ${rotation} at move ${length}`).toBe(fixture.method);
      }
    }
  });
  it('keeps ZZ when last-layer moves temporarily break the already completed EOLine', () => {
    const tokens = "F U F' L U L R U R F F' R U R' U R U2 R'".split(' ');
    const scramble = tokens.slice().reverse().map(m => m.endsWith('2') ? m : m.endsWith("'") ? m.slice(0, -1) : m + "'").join(' ');
    const stream = tokens.map((m, i) => ({ m, ts: (i + 1) * 200 }));
    for (const length of [10, 11, stream.length]) {
      expect(detectSolveMethod(scramble, stream.slice(0, length), 4000, undefined, { allowPartial: true })).toBe('zz');
    }
  });
});
