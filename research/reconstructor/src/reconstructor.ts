/**
 * reconstructor.ts — 从两帧之间的贴纸颜色变化推断单步转动 (纯逻辑, 无图像依赖)
 *
 * 流程: 在相机可见面上采样几个固定观测点 -> 分类为 6 种颜色之一 ->
 * 穷举所有候选转动通过 CubeState, 取预测颜色与观测最吻合的一个。
 *
 * 图像采样由 vision/hsv-sampler.ts 提供; 本模块只吃已经量化好的观测颜色。
 *
 * 相机 ↔ solver 坐标映射 (load-bearing, 见 CLAUDE.md):
 * 相机从正面看, solver 的"背面"B (facelet 45-53) 是相机的近/中心面, 且左右镜像 —
 * solver L 对应用户 R, 反之亦然。故 MOVE_MAP 把 L↔R 互换后再返回面向用户的标签。
 */

import { CubeState, type Color } from "./cube-state.ts";

/** 分类结果: 6 种贴纸颜色码 (见 cube-state Color), 或 -1 = 未知 */
export type Classified = Color | -1;

/** OpenCV 8-bit HSV: H∈[0,180] S,V∈[0,255] */
export type Hsv = readonly [h: number, s: number, v: number];

export const COLOR_NAMES: Record<Classified, string> = {
  [-1]: "Unknown",
  0: "White",
  1: "Red",
  2: "Green",
  3: "Yellow",
  4: "Orange",
  5: "Blue",
};

/** 按 HSV 将采样点粗分类为 6 种魔方色 (阈值来自原 classify_color_dynamic) */
export function classifyColor([h, s, v]: Hsv): Classified {
  if (v < 50) return 5; // 过暗 -> 蓝 (黑常被误判)
  if (s < 40 && v > 150) return 0; // 白

  const isRedOrangeHue = h < 25 || h > 160;
  if (isRedOrangeHue) return s > 90 ? 1 : 4; // 红 / 橙 (靠饱和度区分)

  if (h >= 25 && h < 40) return 3; // 黄
  if (h >= 40 && h < 80) return 2; // 绿
  if (h >= 80 && h < 130) return 5; // 蓝
  return -1; // 未知
}

/** 观测点: 相对坐标 + 对应的 solver facelet 编号 */
export interface SamplePoint {
  readonly rel: readonly [number, number];
  readonly facelet: number;
}

// B 面 (相机近面) 上层三点。facelet 编号与几何位置见 analyze-moves 的输出。
export const SAMPLE_POINTS: readonly SamplePoint[] = [
  { rel: [0.48, 0.45], facelet: 46 }, // B面顶层中心 -> 检测 U/U'
  { rel: [0.42, 0.46], facelet: 47 }, // B面左上 -> 检测 L/L' (User R/R')
  { rel: [0.55, 0.44], facelet: 45 }, // B面右上 -> 检测 R/R' (User L/L')
];

/** R 面中心 — 仅作诊断基准点打印, 不参与分类 (原 ref_R_hsv, 分类里其实没用到) */
export const REF_R_CENTER: readonly [number, number] = [0.64, 0.48];

// Solver Move -> User Move (相机镜像): 只有 L↔R 需要互换;
// 其余面 determineMove 用 `?? move` 原样返回, 无需在此列出。
export const MOVE_MAP: Readonly<Record<string, string>> = {
  L: "R", "L'": "R'", L2: "R2",
  R: "L", "R'": "L'", R2: "L2",
};

// 候选转动集合。刻意不含 D2/F2/B2 —— 这是针对当前机位的标定裁剪
// (相机只看得到 B 面上层, 这几个半转在该视角下无法区分), 与原 reconstructor 一致。
export const POSSIBLE_MOVES = [
  "U", "U'", "U2", "D", "D'", "L", "L'", "R", "R'", "F", "F'", "B", "B'",
] as const;

/** 该 facelet 上, B 面的初始色 = 蓝 (5)。预测仍为蓝表示该点无变化, 忽略。 */
const B_FACE_INITIAL: Color = 5;

export interface Observation {
  readonly facelet: number;
  readonly color: Classified;
}

export interface RankedMove {
  readonly move: string; // 已映射为面向用户的标签
  readonly score: number;
  readonly matches: number;
}

export interface DetermineResult {
  readonly move: string;
  readonly ranked: readonly RankedMove[];
}

export const UNKNOWN_MOVE = "未知转动";

/**
 * 穷举候选转动, 用观测颜色打分, 返回最佳的面向用户的转动标签。
 * 打分: 预测该 facelet 发生变化(非蓝)时, 命中 +1, 不符 -1; 预测无变化则忽略。
 */
export function determineMove(observations: readonly Observation[]): DetermineResult {
  const ranked: RankedMove[] = [];

  for (const move of POSSIBLE_MOVES) {
    const cube = new CubeState().apply(move);
    let score = 0;
    let matches = 0;

    for (const { facelet, color } of observations) {
      const pred = cube.getColor(facelet);
      if (pred === B_FACE_INITIAL) continue; // 预测无变化 -> 忽略背景噪音
      if (color === pred) {
        score += 1;
        matches += 1;
      } else {
        score -= 1;
      }
    }

    if (score > 0) ranked.push({ move: MOVE_MAP[move] ?? move, score, matches });
  }

  // 先按分数, 再按命中数降序
  ranked.sort((a, b) => b.score - a.score || b.matches - a.matches);

  return { move: ranked[0]?.move ?? UNKNOWN_MOVE, ranked };
}
