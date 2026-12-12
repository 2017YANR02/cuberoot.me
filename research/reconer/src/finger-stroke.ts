// Offline U-layer baseline. One observation window covers one stroke, including
// single-finger repeats. Only measured, anatomically identified points belong here.
export const fingers = ["L2", "L3", "R2", "R3"] as const;
export type Finger = typeof fingers[number];
type Point = [number, number];
type Sample = { tip: Point; base: Point };
type Frame = {
  frame: number; ptsMs: number; pitch: number;
  fingers: Partial<Record<Finger, Sample>>;
  body: Record<string, Point>; // stationary-layer stickers used to subtract camera motion
  upper: Record<string, Point>; // visible physical sticker IDs, stable within this window
};
export type Window = {
  id: string; group: string; performer: string; move: string; stroke: number;
  boundary: "manual" | "automatic" | "synthetic"; maxGapMs: number; frames: Frame[];
};
export type Label = { id: string; driver: Finger | null; evidence: "visible" | "synthetic" | "auxiliary" | "retrospective" | "unknown" };
export type Channel = "cube" | "hand" | "joint";
type Features = { hand: number[]; joint: number[] | null; frames: number[]; handFrames: number[]; sticker: string | null };
type Example = { active: boolean; hand: number[]; joint: number[] | null };
export type StrokeModel = {
  version: 1 | 2; groups: string[]; performers: string[];
  counts: Record<string, Partial<Record<Finger, number>>>; examples: Example[];
};
const modes = ["U", "U'", "U2", "U2'"];
const length = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const difference = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const finitePoint = (v: unknown): v is Point => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
const nonempty = (v: unknown) => typeof v === "string" && !!v.trim();

export function checkWindows(windows: Window[]) {
  const ids = new Set<string>();
  for (const w of windows) {
    if (!nonempty(w.id) || ids.has(w.id) || !nonempty(w.group) || !nonempty(w.performer)
      || !["manual", "automatic", "synthetic"].includes(w.boundary) || !modes.includes(w.move) || !(w.stroke === 1 || w.stroke === 2 && w.move.includes("2"))
      || !Number.isFinite(w.maxGapMs) || w.maxGapMs <= 0 || !w.frames.length) throw Error("Invalid stroke window: " + w.id);
    ids.add(w.id);
    let prev = -Infinity, prevFrame = -1;
    for (const r of w.frames) {
      if (!Number.isSafeInteger(r.frame) || r.frame <= prevFrame || !Number.isFinite(r.ptsMs) || r.ptsMs <= prev
        || !Number.isFinite(r.pitch) || r.pitch <= 0 || ![...Object.values(r.upper), ...Object.values(r.body)].every(finitePoint)) throw Error("Invalid frame: " + w.id);
      for (const [key, p] of Object.entries(r.fingers)) {
        if (!fingers.includes(key as Finger) || !finitePoint(p.tip) || !finitePoint(p.base)) throw Error("Invalid hand: " + w.id);
      }
      prev = r.ptsMs; prevFrame = r.frame;
    }
  }
}

function bodyMotion(a: Frame, b: Frame): Point | null {
  const displacements = Object.keys(a.body).filter(id => b.body[id]).map(id => difference(b.body[id], a.body[id]));
  if (displacements.length < 2) return null;
  const center = (axis: number) => {
    const sorted = displacements.map(d => d[axis]).sort((x, y) => x - y);
    return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
  };
  return [center(0), center(1)];
}

// Both quantities are relative to the stationary layers. A nearby finger fixed
// to the body cannot drive a sticker travelling past it in either interval.
function followsLayer(tip: Point, sticker: Point, body: Point): boolean {
  const [tx, ty] = difference(tip, body);
  const [sx, sy] = difference(sticker, body);
  return tx*sx + ty*sy >= 0.5 * (sx*sx + sy*sy);
}

function describe(w: Window, finger: Finger, version: StrokeModel["version"]): Features | null {
  const motion: number[] = [], extension: number[] = [];
  const support = new Set<number>();
  const duration = w.frames.at(-1)!.ptsMs - w.frames[0].ptsMs;
  let best: { cost: number; features: number[]; frames: number[]; sticker: string } | undefined;
  for (let i = 1; i < w.frames.length; i++) {
    const [a, b] = [w.frames[i - 1], w.frames[i]];
    const p = a.fingers[finger], q = b.fingers[finger];
    const dt = b.ptsMs - a.ptsMs;
    if (!p || !q || dt > w.maxGapMs) continue;
    const scale = (a.pitch + b.pitch) / 2;
    const u = difference(p.tip, p.base), v = difference(q.tip, q.base);
    // Normalize by this finger’s projected length, independent of cube geometry.
    const fingerScale = (Math.hypot(...u) + Math.hypot(...v)) / 2;
    if (fingerScale < 1) continue;
    motion.push(length(u, v) / fingerScale * duration / dt);
    extension.push((Math.hypot(...v) - Math.hypot(...u)) / fingerScale * duration / dt);
    support.add(a.frame); support.add(b.frame);
    if (i < 2) continue;
    const c = w.frames[i - 2], old = c.fingers[finger];
    if (!old || a.ptsMs - c.ptsMs > w.maxGapMs) continue;
    const body1 = bodyMotion(c, a), body2 = bodyMotion(a, b);
    if (!body1 || !body2) continue;
    for (const [sticker, x] of Object.entries(a.upper)) {
      const y = b.upper[sticker], z = c.upper[sticker];
      if (!y || !z) continue;
      const d1 = difference(x, z), d2 = difference(y, x);
      const scale1 = (c.pitch + a.pitch) / 2;
      const proximity = Math.max(length(old.tip, z) / c.pitch, length(p.tip, x) / a.pitch, length(q.tip, y) / b.pitch);
      const tip1 = difference(p.tip, old.tip), tip2 = difference(q.tip, p.tip);
      if (version === 2 && (!followsLayer(tip1, d1, body1) || !followsLayer(tip2, d2, body2))) continue;
      const mismatch = Math.max(length(tip1, d1) / scale1, length(tip2, d2) / scale);
      const travel = Math.min(length(d1, body1) / scale1, length(d2, body2) / scale);
      // A stationary or distant sticker cannot establish a local correspondence.
      if (travel < 0.08 || proximity > 1.25) continue;
      const cost = proximity + mismatch;
      if (!best || cost < best.cost) best = { cost, features: [proximity, mismatch], frames: [c.frame, a.frame, b.frame], sticker };
    }
  }
  if (!motion.length) return null;
  const hand = [mean(motion), mean(extension)];
  return { hand, joint: best ? [...hand, ...best.features] : null,
    handFrames: [...support], frames: best?.frames ?? [], sticker: best?.sticker ?? null };
}

export function train(windows: Window[], labels: Label[], version: StrokeModel["version"] = 1): StrokeModel {
  checkWindows(windows);
  const byId = new Map(windows.map(w => [w.id, w]));
  const ids = new Set<string>(), groups = new Set<string>(), performers = new Set<string>();
  const model: StrokeModel = { version, counts: {}, groups: [], performers: [], examples: [] };
  for (const label of labels) {
    const w = byId.get(label.id);
    if (!w || ids.has(label.id)) throw Error("Missing or duplicate label window: " + label.id);
    ids.add(label.id);
    if (!["visible", "synthetic", "auxiliary", "retrospective", "unknown"].includes(label.evidence)
      || label.driver !== null && !fingers.includes(label.driver)) throw Error("Invalid label: " + label.id);
    if (!label.driver || !["visible", "synthetic"].includes(label.evidence)) continue;
    groups.add(w.group); performers.add(w.performer);
    const counts = model.counts[w.move + "/" + w.stroke] ??= {};
    counts[label.driver] = (counts[label.driver] ?? 0) + 1;
    for (const finger of fingers) {
      const feature = describe(w, finger, model.version);
      if (feature) model.examples.push({ active: finger === label.driver, hand: feature.hand, joint: feature.joint });
    }
  }
  if (!groups.size) throw Error("No directly labelled training strokes");
  model.groups = [...groups]; model.performers = [...performers];
  return model;
}

export function predict(model: StrokeModel, w: Window, channel: Channel) {
  let measuredHand = false, measuredFeature = false;
  const scores: { finger: Finger; score: number; frames: number[]; sticker: string | null }[] = [];
  for (const finger of fingers) {
    if (channel === "cube") {
      const counts = model.counts[w.move + "/" + w.stroke];
      if (counts?.[finger]) scores.push({ finger, score: counts[finger]!, frames: [], sticker: null });
      continue;
    }
    const feature = describe(w, finger, model.version), vector = feature?.[channel];
    if (feature) measuredHand = true;
    if (!feature || !vector) continue;
    measuredFeature = true;
    let pos = Infinity, neg = Infinity;
    // Share across anatomical hands and fingers. No actor, template or view IDs are features.
    for (const row of model.examples) {
      const other = row[channel];
      if (!other) continue;
      const d = Math.hypot(...other.map((n, i) => n - vector[i]));
      if (row.active) pos = Math.min(pos, d);
      else neg = Math.min(neg, d);
    }
    if (!Number.isFinite(pos + neg) || pos >= neg) continue;
    scores.push({ finger, score: (neg - pos) / (neg + pos), frames: channel === "joint" ? feature.frames : feature.handFrames,
      sticker: channel === "joint" ? feature.sticker : null });
  }
  scores.sort((a, b) => b.score - a.score);
  const winner = scores[0];
  const ambiguous = scores.length > 1 && winner.score - scores[1].score <= (channel === "cube" ? 0 : 0.10);
  const candidate = winner && !ambiguous ? winner : null;
  let reason = "candidate";
  if (!candidate) {
    if (ambiguous) reason = "ambiguous";
    else if (channel === "cube") reason = "no-move-prior";
    else if (!measuredHand) reason = "no-continuous-finger-observation";
    else if (!measuredFeature) reason = "no-nearby-moving-sticker-chain";
    else reason = "no-positive-match";
  }
  return { id: w.id, channel, candidate: candidate?.finger ?? null,
    frames: candidate?.frames ?? [], sticker: candidate?.sticker ?? null,
    reason };
}
