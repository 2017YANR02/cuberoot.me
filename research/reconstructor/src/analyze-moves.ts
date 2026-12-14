/**
 * analyze-moves.ts — 分析各转动对 B 面 (相机视角) 的影响, 作为标定参考。
 *
 * B 面在 solver 视角编号 45-53; 相机视角左右镜像:
 *   solver:  45 46 47      camera:  47 46 45
 *            48 49 50               50 49 48
 *            51 52 53               53 52 51
 */

import { CubeState, COLOR_LETTERS, type Color } from "./cube-state.ts";

// solver facelet -> 相机视角网格 (row, col)
const SOLVER_TO_CAM: Readonly<Record<number, readonly [number, number]>> = {
  45: [0, 2], 46: [0, 1], 47: [0, 0],
  48: [1, 2], 49: [1, 1], 50: [1, 0],
  51: [2, 2], 52: [2, 1], 53: [2, 0],
};

const MOVES = [
  "U", "U2", "U'", "D", "D2", "D'",
  "R", "R2", "R'", "L", "L2", "L'",
  "F", "F2", "F'", "B", "B2", "B'",
] as const;

// B 面初始色 = 蓝 (5); 非蓝即被该转动改变
const B_FACE_INITIAL: Color = 5;

export interface BFaceEffect {
  readonly move: string;
  /** 相机视角 3x3 颜色网格 */
  readonly grid: Color[][];
  /** 变化模式描述 */
  readonly pattern: string;
}

export function analyzeBFace(): BFaceEffect[] {
  return MOVES.map((move) => {
    const cube = new CubeState().apply(move);
    const grid: Color[][] = Array.from({ length: 3 }, () =>
      Array.from({ length: 3 }, () => B_FACE_INITIAL),
    );
    const changed: Array<[number, number]> = [];

    for (let si = 45; si < 54; si++) {
      const [r, c] = SOLVER_TO_CAM[si]!;
      const color = cube.getColor(si);
      grid[r]![c] = color;
      if (color !== B_FACE_INITIAL) changed.push([r, c]);
    }

    let pattern: string;
    if (changed.length > 0) {
      const rows = [...new Set(changed.map(([r]) => r))].sort();
      const cols = [...new Set(changed.map(([, c]) => c))].sort();
      pattern = `rows=[${rows.join(", ")}] cols=[${cols.join(", ")}]`;
    } else {
      pattern = "B面无变化";
    }

    return { move, grid, pattern };
  });
}

export function formatBFaceAnalysis(): string {
  const lines = [
    "=== 各转动对 B 面的影响 (相机视角) ===",
    "相机视角 B 面:  col0 col1 col2",
    "",
  ];
  for (const { move, grid, pattern } of analyzeBFace()) {
    const gridStr = grid.map((row) => row.map((c) => COLOR_LETTERS[c]).join(" ")).join(" | ");
    lines.push(`  ${move.padEnd(3)}: [${gridStr}]  ${pattern}`);
  }
  return lines.join("\n");
}
