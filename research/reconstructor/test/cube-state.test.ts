import { test } from "node:test";
import assert from "node:assert/strict";
import { CubeState, tokenize } from "../src/cube-state.ts";

test("solved state", () => {
  assert.ok(new CubeState().isSolved());
});

test("Sexy Move x6 = Identity", () => {
  const cube = new CubeState();
  for (let i = 0; i < 6; i++) cube.apply("R U R' U'");
  assert.ok(cube.isSolved());
});

test("U4 = Identity", () => {
  assert.ok(new CubeState().apply("U U U U").isSolved());
});

test("R4 = Identity", () => {
  assert.ok(new CubeState().apply("R R R R").isSolved());
});

test("all face^4 = Identity", () => {
  for (const move of ["U", "D", "L", "R", "F", "B"]) {
    assert.ok(new CubeState().apply(`${move} ${move} ${move} ${move}`).isSolved(), `${move}4`);
  }
});

test("all X * X' = Identity", () => {
  for (const move of ["U", "D", "L", "R", "F", "B"]) {
    assert.ok(new CubeState().apply(`${move} ${move}'`).isSolved(), `${move} ${move}'`);
  }
});

test("wide r r' = Identity", () => {
  assert.ok(new CubeState().apply("r r'").isSolved());
});

test("wide f f' = Identity", () => {
  assert.ok(new CubeState().apply("f f'").isSolved());
});

test("wide u u' = Identity", () => {
  assert.ok(new CubeState().apply("u u'").isSolved());
});

test("superflip is not solved", () => {
  const cube = new CubeState();
  cube.apply("U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2");
  assert.ok(!cube.isSolved());
});

test("GT solution forward + reverse = Identity", () => {
  const gt =
    "F L2 D' L' U R' F R2 U R' U2 L' U L R' U2 R U D' L F' L' F L U L' U' f U2 R U R' U2 f' U L' R U R' U' L U2 R U2 R' U'";
  const inv: Record<string, string> = {
    U: "U'", "U'": "U", U2: "U2", D: "D'", "D'": "D", D2: "D2",
    L: "L'", "L'": "L", L2: "L2", R: "R'", "R'": "R", R2: "R2",
    F: "F'", "F'": "F", F2: "F2", B: "B'", "B'": "B", B2: "B2",
    f: "f'", "f'": "f",
  };
  const gtRev = tokenize(gt).reverse().map((t) => inv[t]!).join(" ");
  const cube = new CubeState();
  cube.apply(gt).apply(gtRev);
  assert.ok(cube.isSolved());
});

test("to_color_string is correct for solved cube", () => {
  const expected = "UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB";
  assert.equal(new CubeState().toColorString(), expected);
});

test("U2' == U2", () => {
  const a = new CubeState().apply("U2");
  const b = new CubeState().apply("U2'");
  assert.deepEqual(a.facelets, b.facelets);
});
