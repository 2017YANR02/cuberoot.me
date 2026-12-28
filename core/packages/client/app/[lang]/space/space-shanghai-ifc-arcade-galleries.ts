import * as THREE from 'three';
import { length, ribbon, scaled, type Plan, type Point } from './space-shanghai-block';
import { course, section, strip, type Arcade, type Mat } from './space-shanghai-ifc-arcade-kit';
import { close, inset, L1, L2, L3, L4, roof, wells, xyz, type ArcadePlan } from './space-shanghai-ifc-arcade-plan';

// ShapeGeometry with x,z as its 2D axes becomes a downward facing soffit.
// Keep actual holes in both the structural deck and the lining below it.
export function ceiling(s: Arcade, points: Plan, holes: Plan[], y: number, material: Mat) {
  const row = (p: Plan) => p.map(([x, z]) => new THREE.Vector2(x, z));
  const shape = new THREE.Shape(row(points));
  shape.holes = holes.map(p => new THREE.Path(row(p)));
  s.g.add(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), material, [0, y, 0]);
}

// Rolled white fascia, lower shadow gap and the brass shoe of the
// frameless guard. Along the open ends the strips stop at the landing.
function gallery(s: Arcade, path: Plan, y: number, closed: boolean, full: boolean) {
  const { g, m } = s;
  const visible = full ? .17 : .12;
  const depth = full ? .219 : .158;
  section(g, path, [
    [-.012, y], [visible, y], [depth, y - .11], [depth, y - .711], [.142, y - .842],
  ], m.ivory, closed);
  strip(g, path, y - .868, y - .837, .142, m.brass, closed);
  strip(g, path, y - .946, y - .863, .131, m.warm, closed);
  section(g, path, [
    [.131, y - .941], [.16, y - 1.01], [-.018, y - 1.095],
  ], m.soffit, closed);
  strip(g, path, y - .147, y - .13, depth + .006, m.nickel, closed);
  parapet(s, path, y, closed, full);
}

// A new upper-level landing can interrupt the guard without moving a
// single fascia or soffit. The end posts are only needed on an open run.
export function parapet(s: Arcade, path: Plan, y: number, closed: boolean, full: boolean) {
  const { g, m } = s;
  // Graphite shadow at the foot and a much lighter continuous top rail.
  section(g, path, [[-.191, y], [-.191, y + .113], [-.052, y + .113], [-.052, y]], m.brass, closed);
  strip(g, path, y + .086, y + 1.134, -.121, m.glass, closed);
  section(g, path, [
    [-.168, y + 1.095], [-.168, y + 1.155], [-.075, y + 1.158], [-.075, y + 1.095], [-.168, y + 1.095],
  ], m.nickel, closed);
  if (full) strip(g, path, y + .116, y + .146, -.114, m.white, closed);
  const run = inset(path, -.12, closed);
  for (let i = 0; i < run.length; i++) {
    const a = run[i], b = run[(i + 1) % run.length];
    if (!closed && i === run.length - 1) {
      g.beam(xyz(a, y + .08), xyz(a, y + 1.12), .068, m.nickel);
      continue;
    }
    const n = Math.max(1, Math.round(length(a, b) / 1.91));
    for (let k = 0; k < n; k++) {
      if (!full && i % 2) continue;
      const p: Point = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      g.beam(xyz(p, y + .102), xyz(p, y + 1.103), full ? .024 : .032, m.nickel, .031);
    }
  }
}

// Indirect daylight is transmitted by the opal liner below the solid
// garden plate. The original barrel skylight and roof garden are untouched.
function skylight(s: Arcade, rim: Plan, long: boolean) {
  const { g, m } = s;
  const average = (j: number) => rim.reduce((v, p) => v + p[j], 0) / rim.length;
  const centre: Point = [average(0), average(1)];
  const eave = inset(rim, -.66, true);
  const ridge = scaled(rim, long ? .463 : .573, centre);
  const lower = roof - 1.268, upper = roof - .123;
  const row = (p: Plan, y: number) => close(p).map(q => xyz(q, y));
  // A faceted reveal makes the roof readable when seen from the lower floors.
  ribbon(g, row(ridge, upper), row(eave, lower), m.vault);
  ceiling(s, ridge, [], upper, m.vault);
  course(g, rim, lower, -.66, -2.23, m.ivory, true);
  strip(g, rim, lower, lower + .108, -.662, m.white, true);
  strip(g, ridge, upper - .116, upper, .0, m.nickel, true);
  for (let i = 0; i < rim.length; i += 2) {
    const point = xyz(eave[i], lower - .045);
    const peak = xyz(ridge[i], upper - .061);
    g.beam(point, peak, .081, m.ivory, .122);
    if (!long || !(i % 4)) {
      const j = (i + 2) % rim.length;
      g.beam(point, xyz(ridge[j], upper - .061), .046, m.nickel, .068);
    }
  }
  // Across the centre there is a structural grid rather than a filled box.
  for (let i = 2; i < ridge.length / 2; i += 3) {
    g.beam(xyz(ridge[i], upper - .071), xyz(ridge[ridge.length - i], upper - .071), .087, m.ivory, .122);
  }
}

// Only the returns visible above L2 are made here. The upper levels do
// not extend into the future sales floors or across a tower footprint.
function upperReturn(s: Arcade, rim: Plan, long: boolean) {
  const { g, m } = s;
  gallery(s, rim, L3, true, false);
  gallery(s, rim, L4, true, false);
  course(g, rim, L4, -2.2, .004, m.stone, true);
  course(g, rim, L4 - 1.087, .017, -2.2, m.soffit, true);
  strip(g, rim, L4 - 1.087, L4, .005, m.ivory, true);
  const back = close(inset(rim, -2.177, true));
  for (const [base, top] of [[L3, L4 - 1.081], [L4, roof - 1.263]]) {
    const sheet = (y: number) => back.map(p => xyz(p, y));
    ribbon(g, sheet(top - .54), sheet(base - .005), m.liner, (u, t) => [u, 1.4 + (1 - t) * 5.285]);
    strip(g, rim, top - .553, top, -2.163, m.ivory, true);
    strip(g, rim, top - .536, top - .488, -2.139, m.warm, true);
    for (let i = 0; i < back.length - 1; i += 4) {
      g.beam(xyz(back[i], base), xyz(back[i], top), .334, m.brass, .417);
    }
  }
  skylight(s, rim, long);
}

export function floorPlates(s: Arcade, plan: ArcadePlan) {
  const { g, m } = s;
  // The 116 mm polished finish rests on the existing .094 m rough slab.
  g.extrude({ points: plan.street }, .089, L1 - .089, m.stone);
  const deck = (points: Plan, level: number) => {
    g.extrude({ points, holes: wells }, level - 1.081, 1.081, m.stone);
    ceiling(s, points, wells, level - 1.088, m.soffit);
  };
  deck(plan.upper, L2);
  deck(plan.street, L3);
  gallery(s, plan.loggia.slice().reverse(), L2, false, true);
  for (const [index, rim] of wells.entries()) {
    const slot = index > 1;
    gallery(s, rim, L2, slot, true);
    for (const y of [L1, L2]) {
      // The paired stone bands follow the same curve as the balcony.
      course(g, rim, y + .006, -1.05, -.78, m.inlay, true);
      course(g, rim, y + .006, -.663, -.62, m.brass, true);
    }
    if (!slot) {
      course(g, rim, L1 + .007, .358, .479, m.inlay, true);
      course(g, rim, L1 + .007, .548, .586, m.brass, true);
    }
    upperReturn(s, rim, slot);
  }
}
