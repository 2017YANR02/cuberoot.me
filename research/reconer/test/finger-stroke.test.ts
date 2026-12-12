import { describe, expect, it } from "vitest";
import { predict, train } from "../src/finger-stroke.ts";
import type { StrokeModel, Window } from "../src/finger-stroke.ts";

const model: StrokeModel = { version: 1, groups: [], performers: [], counts: {}, examples: [
  { active: true, hand: [0, 0], joint: [0, 0, 0, 0] },
  { active: false, hand: [1, 1], joint: [1, 1, 1, 1] },
] };
function window(): Window {
  return { id: "test", group: "source", performer: "subject", move: "U2'", stroke: 2, boundary: "manual", maxGapMs: 50,
    frames: [0, 1, 2].map(i => ({ frame: i, ptsMs: i * 30, pitch: 10, upper: { a: [10+i, 0] },
      body: { b: [0, 1], c: [0, 4] }, fingers: { R3: { tip: [10+i, 0], base: [i, 0] } } })) };
}
describe("stroke evidence", () => {
  it("retains the same physical sticker and reports original frames", () => {
    expect(predict(model, window(), "joint")).toMatchObject({ candidate: "R3", sticker: "a", frames: [0, 1, 2] });
  });
  it("rejects a sticker identity swap, camera pan, and a long gap", () => {
    const w = window();
    w.frames[2].upper = { b: [12, 0] };
    expect(predict(model, w, "joint").candidate).toBeNull();
    w.frames = window().frames;
    w.frames.forEach((r,i) => { r.body = { b: [i, 1], c: [i, 4] }; });
    expect(predict(model, w, "joint").candidate).toBeNull();
    w.frames = window().frames; w.frames[2].ptsMs = 160;
    expect(predict(model, w, "joint").candidate).toBeNull();
  });
  it("rejects a stationary fingertip beside a turning layer while replaying legacy models", () => {
    const w = window();
    w.frames.forEach(r => { r.fingers.R3 = { tip: [10, 0], base: [0, 0] }; });
    expect(predict(model, w, "joint").candidate).toBe("R3");
    expect(predict({ ...model, version: 2 }, w, "joint").candidate).toBeNull();
    expect(predict({ ...model, version: 2 }, window(), "joint").candidate).toBe("R3");
  });
  it("keeps retrospective identity out of training", () => {
    expect(() => train([window()], [{ id: "test", driver: "R3", evidence: "retrospective" }])).toThrow("No directly labelled");
  });
});
