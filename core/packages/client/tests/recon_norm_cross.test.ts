/**
 * /recon 详情页那个 ⇄ 按钮 —— 把十字段写成纯单层转 + 一个前缀转体。
 * =========================================================================
 *
 * 起因是用户报的 `/recon/2473`:那把的十字整个就是一个 `M'`,而按钮压根没出现 ——
 * 判据只认宽转动,不认中层。补上之后 `M'` 得展开成 `R' L x`,**那个 `x` 不能省**:
 * 省了之后十字之后的每一步都错位。
 *
 * 所以这里每一条都拿魔方模型对着原文验一次「重写前后是同一个置换」,而不是比字符串
 * —— 比字符串只能证明它没变,证明不了它是对的。
 */

import { describe, it, expect } from 'vitest';

import {
  buildReconGroundTruth,
  buildNormalizedSolution,
  canonicalizeReconSolution,
  findCrossLineIndex,
  hasNormalizableCrossMove,
  reconCandidateMetadataBlockers,
} from '@cuberoot/shared/recon-ground-truth';
import { timerHalfTurns } from '@cuberoot/shared/alg-notation';
import { normalize } from '@/lib/recon-norm-cross';
import { applyOneToken } from '@/app/[lang]/timer/_lib/cube/apply_token';
import { solved, facesEqual } from '@/app/[lang]/timer/_lib/cube/state';

/** 整段复盘 → 转动序列(丢掉 `//` 注释和空行)。 */
function algOf(solution: string): string[] {
  return solution.split(/\r?\n/)
    .map(l => (l.includes('//') ? l.slice(0, l.indexOf('//')) : l))
    .join(' ')
    .trim().split(/\s+/).filter(Boolean);
}

function apply(tokens: readonly string[]) {
  let st = solved(3);
  for (const t of tokens) st = applyOneToken(st, t);
  return st;
}

describe('什么时候挂 ⇄ 按钮', () => {
  it('十字段里的中层也算 —— `/recon/2473` 就是这么一个按钮都没有的', () => {
    expect(hasNormalizableCrossMove("M' // cross")).toBe(true);
    expect(hasNormalizableCrossMove('U M2 U // cross\nR U R\' // GR')).toBe(true);
  });

  it('宽转动照旧算', () => {
    expect(hasNormalizableCrossMove("r U R' // cross")).toBe(true);
    expect(hasNormalizableCrossMove("Rw U R' // cross")).toBe(true);
  });

  it('纯单层转的十字不挂 —— 没什么可换的', () => {
    expect(hasNormalizableCrossMove("D R' F D2 // cross")).toBe(false);
    // Cross-line rotations belong in the separate inspection line.
    expect(hasNormalizableCrossMove("x' z' D R' // cross")).toBe(true);
    expect(hasNormalizableCrossMove("x' z' // insp\nD R' // cross")).toBe(false);
  });

  it('十字之后的中层不算 —— 这个按钮只管十字段', () => {
    expect(hasNormalizableCrossMove("D R' // cross\nM2 U M2 // PLL")).toBe(false);
  });

  it('认不出十字行就不挂', () => {
    expect(hasNormalizableCrossMove("M' U R")).toBe(false);
    expect(hasNormalizableCrossMove('')).toBe(false);
  });
});

describe('中层展开', () => {
  it('2795 十字中的单层半转统一记为 2', () => {
    const text = "x' z' // insp\nU' r' R2 U' R2' D' R2 // W psxcross (OB) cancel into\nU R' U'D' // xxcross (RG)";
    const result = buildNormalizedSolution(text)!;
    const crossMoves = algOf(result.split('\n')[1]);
    expect(crossMoves.filter(move => /^[URFDLB]2'?$/.test(move)).map(move => move.slice(1)))
      .toEqual(['2', '2', '2']);
    expect(result.split('\n')[2]).toBe(text.split('\n')[2]);
    expect(facesEqual(apply(algOf(text)), apply(algOf(result)))).toBe(true);
  });

  it('换面后的半转统一记为 2，宽转和中层仍正常展开', () => {
    const text = "R2' r U2 M' F2 // cross\nR2' // PLL";
    const result = buildNormalizedSolution(text)!;
    const moves = algOf(result.split('\n')[0]);
    expect(moves.filter(move => /^[URFDLB]2'?$/.test(move)).map(move => move.slice(1)))
      .toEqual(['2', '2', '2']);
    expect(result.split('\n')[1]).toBe("R2 // PLL");
    expect(facesEqual(apply(algOf(text)), apply(algOf(result)))).toBe(true);
  });

  it("`M'` 就是用户说的 `R' L x`(转体收进前缀写在最前)", () => {
    expect(buildNormalizedSolution("M' // cross")).toBe("x R' L // cross");
  });

  it('展开之后没有中层、没有宽转动剩下', () => {
    const out = buildNormalizedSolution("M' U M2 // cross") as string;
    const crossTokens = algOf(out.split(/\r?\n/).slice(0, findCrossLineIndex(out) + 1).join('\n'));
    for (const tok of crossTokens) {
      expect(/^[MES]/.test(tok), tok).toBe(false);
      expect(/^[rludfb]/.test(tok) || tok.includes('w'), tok).toBe(false);
    }
  });

  it('`normalize` 默认不展开 —— 别的调用方(转视角 / 首段判定)吃的还是中层', () => {
    expect(normalize(["M'"])).toEqual(["M'"]);
    expect(normalize(["M'"], { expandSlices: true })).toEqual(['x', "R'", 'L']);
  });
});

describe('重写前后是同一个置换', () => {
  const cases: Array<[string, string]> = [
    ['单个中层(2473 那把)', "M' // cross"],
    ['中层混面转', "U M2 U' M // cross"],
    ['中层 + 后续步骤', "M' // cross\nR U R' U' // GR\nU2 R U R' // GO"],
    ['中层 + 宽转动 + 转体', "x' z' // insp\nU2 r F M' // cross\nR U' R' // GR"],
    ['只有宽转动(老行为不许变)', "x' // insp\nU2 R F r' F' // W xcross\nU' F R' F' R // GR"],
    ['转体夹在中间', "D M2 y R U R' // cross\nU R U' R' // GR"],
  ];

  for (const [name, solution] of cases) {
    it(name, () => {
      const out = buildNormalizedSolution(solution);
      expect(out, name).toBeTruthy();
      expect(facesEqual(apply(algOf(solution)), apply(algOf(out as string))), name).toBe(true);
    });
  }
});

describe('ground truth 文本口径', () => {
  it('只保留真转动与有语义的阶段名', () => {
    expect(canonicalizeReconSolution(
      "(R U) D2U' → ... // W cross (2.960) ↔ (BO)\n... M2' U2 // PLL-Z (0.22+0.80)",
    )).toBe("R U D2 U' // W cross (BO)\nM2 U2 // PLL-Z");
  });

  it('2467 的半转方向不影响基准，四分之一转和注释仍须一致', () => {
    const source = "x' z' // insp\nU2'↓R F r' F' // W xcross (OB)";
    const result = buildReconGroundTruth("R2' U'", source).truth;
    expect(result).toBe("R2 U'\nx2 y // insp\nF2 R D L' F' // W xcross (OB)");
    expect(timerHalfTurns("x2' Rw2' (M2'S2') R' U // 标注 F2'")).toBe("x2 Rw2 (M2S2) R' U // 标注 F2'");
  });

  it('2383 以 Normalize cross 后的文字进入测试', () => {
    const scramble = "R2 F' D' B L R D U' L B2 F2 L2 F D B2 L R U'";
    const solution = [
      "x' z2 // insp",
      "U' r' D R2 U L F' L' D // W xcross (BO)",
      "U2 R U' R' // GO",
    ].join('\n');
    expect(buildReconGroundTruth(scramble, solution).truth).toBe([
      scramble,
      'z2 // insp',
      "F' L' D R2 U L F' L' D // W xcross (BO)",
      "U2 R U' R' // GO",
    ].join('\n'));
  });
});

describe('ground truth 候选池硬过滤', () => {
  const valid = {
    scramble: "R U R' U' F2 D L2 B2 U R2 D' F L' B U2 R' D2 F'",
    solution: "R U R' U' // cross",
    value: '4.12',
    rawTime: 4.12,
  };

  it('完整成绩通过元数据入口校验', () => {
    expect(reconCandidateMetadataBlockers(valid)).toEqual([]);
  });

  it.each([
    ['缺少打乱', { ...valid, scramble: '' }, 'missing_scramble'],
    ['打乱异常短', { ...valid, scramble: "R U R'" }, 'short_scramble'],
    ['缺少解法', { ...valid, solution: '' }, 'missing_solution'],
    ['DNF', { ...valid, value: 'DNF' }, 'dnf_or_dns'],
    ['带时间的 DNF', { ...valid, value: 'DNF(4.12)' }, 'dnf_or_dns'],
    ['DNS', { ...valid, value: 'DNS' }, 'dnf_or_dns'],
    ['Fail 成绩', { ...valid, value: 'Failed' }, 'fail_marker'],
    ['解法含 Fail', { ...valid, solution: 'R U // Fail' }, 'fail_marker'],
    ['成绩为空', { ...valid, value: '' }, 'missing_result'],
    ['原始时间为空', { ...valid, rawTime: null }, 'missing_result'],
    ['原始时间为零', { ...valid, rawTime: 0 }, 'missing_result'],
  ])('%s 直接排除', (_name, source, blocker) => {
    expect(reconCandidateMetadataBlockers(source)).toContain(blocker);
  });
});

it.each(['cross', 'xcross', 'xxcross', 'xxxcross', 'pseudo cross', 'pxcross', 'pxxcross'])(
  'moves cross rotations into inspection for %s and preserves the bottom cross', async label => {
    const { isCross } = await import('@cuberoot/shared/timer/reconstruct/cfop-detect');
    const scramble = "F' L D2 B' R F2 L U' R2 F2 R B U2 L2 D F R D";
    const text = `x' z // insp\nU' R' U2 z L' U' x' D2 R // W ${label}\nU' y L' U' L2 U L' // GR`;
    expect(hasNormalizableCrossMove(text)).toBe(true);
    const result = buildNormalizedSolution(text)!;
    expect(facesEqual(apply(algOf(text)), apply(algOf(result)))).toBe(true);
    const crossLine = result.split('\n')[1];
    expect(algOf(crossLine).every(token => /^[URFDLB](?:2'?|')?$/.test(token))).toBe(true);
    const state = apply(algOf(`${scramble}\n${result.split('\n').slice(0, 2).join('\n')}`));
    expect(isCross(state)).toBe(true);
    expect(state.D[4]).toBe('U');
    expect(result.split('\n')[2]).toBe(text.split('\n')[2]);
  },
);

it('uses an empty inspection row for the prefix instead of leaving it on the cross', () => {
  for (const move of ['r', "l'", 'Uw', 'Fw2', 'M', "S'", 'z', "x'"]) {
    const text = `// insp\n${move} U R // xcross`;
    const result = buildNormalizedSolution(text)!;
    expect(facesEqual(apply(algOf(text)), apply(algOf(result)))).toBe(true);
    expect(algOf(result.split('\n')[1]).every(token => /^[URFDLB](?:2'?|')?$/.test(token))).toBe(true);
  }
});
