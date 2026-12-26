import { describe, it, expect } from 'vitest';
import type { AlgCase, AlgFile } from '@cuberoot/shared/alg';
import { trainingFile } from '@/lib/alg_case_alignment';
import { generateScramble, purifyScramble } from '@/lib/trainer-scramble';

// 「纯打乱」开关:显示/复制那一份只留转动。原打乱不动(store / 缩略图仍吃原文)。
describe('purifyScramble', () => {
  it('剥换握记号 ↑↓·', () => {
    expect(purifyScramble('3x3', "R U ↑ R' U' ↓ R' F · R2")).toBe("R U R' U' R' F R2");
  });

  it('展开分组括号,不留孤立的重复指数', () => {
    expect(purifyScramble('3x3', "F' (L' U2 L U')2 F")).toBe("F' L' U2 L U' L' U2 L U' F");
  });

  it('括号没有指数时只是丢括号', () => {
    expect(purifyScramble('3x3', "(R U R') (U' R' F R F')")).toBe("R U R' U' R' F R F'");
  });

  it('剥上游标注 =/*', () => {
    expect(purifyScramble('3x3', "R U R' U' = R' F R F'")).toBe("R U R' U' R' F R F'");
  });

  it("半圈的撇归一:R2' → R2(宽层同理),但 U3' 不动(它 = U',不是 U3)", () => {
    expect(purifyScramble('3x3', "R2' U2' F2")).toBe('R2 U2 F2');
    expect(purifyScramble('4x4', "3Rw2' u2'")).toBe('3Rw2 u2');
    expect(purifyScramble('3x3', "U3' R")).toBe("U3' R");
  });

  it('合并 setup 原文中相邻的同层转动', () => {
    expect(purifyScramble('3x3', "R U' R' U2 F R' F' R U2 U'"))
      .toBe("R U' R' U2 F R' F' R U");
    expect(purifyScramble('4x4', "Rw R Rw2 M m"))
      .toBe("Rw R Rw2 M m");
  });

  it('五魔方另一套文法,只剥标注不做 2 归一', () => {
    expect(purifyScramble('megaminx', "R++ D-- ↑ R2' U'")).toBe("R++ D-- R2' U'");
  });

  it('excludes solved references but keeps L4E cases missing only secondary views', () => {
    const reference = { setup: "R R'", algs: [[{ alg: "R R'" }]] } as AlgCase;
    const empty = { setup: '', algs: [[{ alg: '' }]] } as AlgCase;
    const valid = { setup: "R U'", algs: [[{ alg: "U R'" }], []] } as AlgCase;
    expect(trainingFile({ puzzle: '2x2', cases: [reference] } as AlgFile).cases).toEqual([]);
    expect(trainingFile({ puzzle: 'sq1', cases: [empty] } as AlgFile).cases).toEqual([]);
    expect(trainingFile({ puzzle: 'pyraminx', cases: [valid] } as AlgFile).cases).toEqual([valid]);
  });

  it('preserves repetitions, third turns and slash notation', () => {
    expect(purifyScramble('megaminx', "(U R U' R')x2")).toBe("U R U' R' U R U' R'");
    expect(purifyScramble('pyraminx', "R2 L2' U' U'")).toBe("R' L U' U'");
    expect(purifyScramble('skewb', "R' R' b")).toBe("R' R' b");
    expect(generateScramble({} as Parameters<typeof generateScramble>[0], 'sq1', 'inv',
      { alternativeSolutions: ['(1,0)/(-3,3)'] })).toBe('(3,-3)/(-1,0)');
  });

  it('sq1 的括号是招式本体,原样返回', () => {
    expect(purifyScramble('sq1', '(1,0)/ (3,0)/ (-1,-1)')).toBe('(1,0)/ (3,0)/ (-1,-1)');
  });

  it('空串 / 已经干净的打乱是恒等', () => {
    expect(purifyScramble('3x3', '')).toBe('');
    expect(purifyScramble('3x3', "R U R' U'")).toBe("R U R' U'");
  });
});
