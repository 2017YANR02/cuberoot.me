import { test } from "node:test";
import assert from "node:assert/strict";
import { CubeState } from "../src/cube-state.ts";
import {
  classifyColor,
  determineMove,
  MOVE_MAP,
  SAMPLE_POINTS,
  type Observation,
} from "../src/reconstructor.ts";

test("classifyColor bins HSV into the 6 cube colors", () => {
  assert.equal(classifyColor([0, 10, 200]), 0, "low-sat bright -> White");
  assert.equal(classifyColor([10, 200, 200]), 1, "warm hue, high sat -> Red");
  assert.equal(classifyColor([10, 60, 200]), 4, "warm hue, mid sat -> Orange");
  assert.equal(classifyColor([170, 200, 200]), 1, "wrap-around hue >160, high sat -> Red");
  assert.equal(classifyColor([30, 200, 200]), 3, "hue 25-40 -> Yellow");
  assert.equal(classifyColor([60, 200, 200]), 2, "hue 40-80 -> Green");
  assert.equal(classifyColor([100, 200, 200]), 5, "hue 80-130 -> Blue");
  assert.equal(classifyColor([60, 200, 30], ), 5, "very dark -> Blue (dark misclassified)");
});

/** 由某个 solver 转动实际造成的 B 面 facelet 颜色, 反过来喂给 determineMove */
function observationsForSolverMove(move: string): Observation[] {
  const cube = new CubeState().apply(move);
  return SAMPLE_POINTS.map((p) => ({ facelet: p.facelet, color: cube.getColor(p.facelet) }));
}

test("determineMove recovers the user-facing move from true facelet colors", () => {
  // solver U' 不镜像 -> user U'  (回归用例 44->45)
  assert.equal(determineMove(observationsForSolverMove("U'")).move, "U'");
  // solver L' 镜像 -> user R'    (回归用例 43->44)
  assert.equal(determineMove(observationsForSolverMove("L'")).move, "R'");
  assert.equal(MOVE_MAP["L'"], "R'"); // 镜像表只保留 L↔R
});

test("determineMove returns UNKNOWN when nothing scores positive", () => {
  // 全部观测为蓝 (B 面初始色) -> 没有转动能得正分
  const allBlue: Observation[] = SAMPLE_POINTS.map((p) => ({ facelet: p.facelet, color: 5 }));
  assert.equal(determineMove(allBlue).move, "未知转动");
});
