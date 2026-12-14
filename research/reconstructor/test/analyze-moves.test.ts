import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeBFace } from "../src/analyze-moves.ts";

test("analyzeBFace covers all 18 moves with 3x3 grids", () => {
  const effects = analyzeBFace();
  assert.equal(effects.length, 18);
  for (const { grid } of effects) {
    assert.equal(grid.length, 3);
    for (const row of grid) assert.equal(row.length, 3);
  }
});

test("U replaces the B-face top row (camera row 0)", () => {
  const u = analyzeBFace().find((e) => e.move === "U")!;
  assert.match(u.pattern, /rows=\[0\]/);
});

test("moves that leave B untouched report no change", () => {
  // D 只动底层, 不影响 B 面上层 — 但 B 面本身受 D 影响吗? 用状态机结果为准。
  const effects = analyzeBFace();
  for (const e of effects) {
    const changedByGrid = e.grid.flat().some((c) => c !== 5);
    const claimsNoChange = e.pattern === "B面无变化";
    assert.equal(claimsNoChange, !changedByGrid, `${e.move} pattern/grid consistency`);
  }
});
