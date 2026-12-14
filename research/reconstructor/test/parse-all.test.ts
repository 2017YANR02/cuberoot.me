import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSegMoves, getFace, splitByFingering } from "../src/parse-all.ts";

test("getFace picks the main face; y is a segment, x is not", () => {
  assert.equal(getFace("UD'"), "U", "compound token -> first main face");
  assert.equal(getFace("L2'x'"), "L");
  assert.equal(getFace("r2"), "R", "wide move -> uppercased face");
  assert.equal(getFace("y'"), "y");
  assert.equal(getFace("x2"), null, "x rotation is not its own segment");
});

test("splitByFingering treats ↑↓· as separators", () => {
  assert.deepEqual(splitByFingering("U2'↓F'"), ["U2'", "F'"]);
  assert.deepEqual(splitByFingering("R·U·R'"), ["R", "U", "R'"]);
  assert.deepEqual(splitByFingering(""), []);
});

test("parseSegMoves extracts splits, labels, and segment count", () => {
  const content = [
    "Splits: 0:10:20:30|",
    "U R' U2'↓F'",
    "y ...L2'x'",
    "5 段",
  ].join("\n");

  const { splits, segLabels, nSegs } = parseSegMoves(content);
  assert.deepEqual(splits, [0, 10, 20, 30]);
  assert.equal(nSegs, 3);
  assert.deepEqual(segLabels, ["U", "R", "U", "F", "y", "L"]);
});

test("parseSegMoves strips // comments and STM/段 count lines", () => {
  const content = ["Splits: 0:5|", "R U // 注释 F", "12 STM"].join("\n");
  const { segLabels } = parseSegMoves(content);
  assert.deepEqual(segLabels, ["R", "U"]);
});
