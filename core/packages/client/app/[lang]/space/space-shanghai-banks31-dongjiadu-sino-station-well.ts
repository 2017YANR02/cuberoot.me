import { ShapeUtils, Vector2 } from 'three';
import { bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { southWay } from './space-shanghai-banks31-dongjiadu-sino-plan';
import {
  bottom, descent, endRail, endTread, escalator, handrail, plaza, rise, station, stationDepth,
  stationRoof, stationWidth, stepDepth, steps,
} from './space-shanghai-banks31-dongjiadu-sino-plaza-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { footing } from './space-shanghai-banks31-jiangnan-kit';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { sides, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, panel, top } from './space-shanghai-raffles-one-kit';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Cut the same opening through the inset paving and all underlying risers.
// The unmodified exterior edges still carry the joints and step lights.
export function landing(k: Landscape, rim: Plan, y: number, cap = false) {
  const { b } = station(k.outline(southWay));
  const d = stationDepth - descent;
  const hole = bayRect(b, 0, -descent - d / 2, b.w, d);
  const vector = ([x, z]: Point) => new Vector2(x, z);
  const points = [...rim, ...hole];
  const pt = (i: number): Vec3 => [points[i][0], y, points[i][1]];
  const surface = cap ? k.paving : k.granite;
  for (const [a, b, c] of ShapeUtils.triangulateShape(rim.map(vector), [hole.map(vector)])) {
    surface.triangle(pt(a), pt(c), pt(b), points[a][0], points[a][1], points[c][0], points[c][1],
      points[b][0], points[b][1]);
  }
  if (cap) return;
  sides(rim, ([x, z], [u, v], _i, span) =>
    surface.quad([x, y, z], [u, y, v], [u, footing, v], [x, footing, z], 0, 0, y - footing, span));
}

function banister(k: Landscape, f: Face, x: number, belt: boolean, dark: Members) {
  const rail = (z: number, offset = 0, side = 0) => {
    const t = Math.max(0, Math.min(1, (z - descent) / (endTread - descent)));
    return f(x + side, plaza + (bottom - plaza) * t + offset, -z);
  };
  const depth = [endRail, descent, endTread, stationDepth - .184];
  const railWidth = belt ? .092 : .051;
  const m = belt ? dark : k.steel;
  for (const h of belt ? [.101, .868, .994] : [.42, .925, 1.014]) {
    for (let i = 0; i < depth.length - 1; i++)
      m.strut(rail(depth[i], h), rail(depth[i + 1], h), railWidth, 8);
  }
  for (const z of [endRail, 5.066, 5.727, 6.415, 6.997, 7.713, 8.441, 9.191])
    k.steel.strut(rail(z, -.174), rail(z, 1.009), belt ? .076 : .053, 6);
  if (!belt) return;
  for (let i = 0; i < depth.length - 1; i++) {
    const a = depth[i], b = depth[i + 1];
    for (const s of both) {
      const l = s === 1 ? a : b, r = s === 1 ? b : a;
      k.steel.quad(rail(l, -.157, .036 * s), rail(r, -.157, .036 * s),
        rail(r, .914, .036 * s), rail(l, .914, .036 * s));
    }
  }
  box(k.steel, x, plaza + .487, -endRail, .133, .899, .095, f);
  box(dark, x, plaza + .869, -endRail + .03, .154, .212, .144, f);
  panel(k.light, x, plaza + .903, -endRail + .122, .063, .048, f);
}

// Only the change of level from the raised mall apron to the lower landing
// fits within the outdoor scene. Keep the right escalator return separate
// from the two walkable flights, ending all three at the tiled back wall.
export function stairHead(k: Landscape, f: Face, dark: Members, enamel: Members) {
  const r = stationWidth / 2, d = stationDepth;
  top(k.granite, -r, r, -descent, .031, plaza + .016, f);
  top(k.paving, -r, r, -d, -endTread, bottom + .016, f);
  for (let i = 0; i < steps; i++) {
    const z = -descent - i * stepDepth, y = plaza - (i + 1) * rise;
    top(k.granite, -r, r, z - stepDepth, z, y + .016, f);
    panel(k.steel, 0, y + .016 + rise / 2, z, stationWidth, rise, f);
    top(k.paving, -r + .077, escalator, z - .053, z - .011, y + .022, f);
    for (let j = 0; j < 15; j++) {
      const x = escalator + .127 + j * .116;
      top(k.steel, x, x + .097, z - stepDepth, z, y + .026, f);
    }
  }
  for (const z of [-4.675, -4.766, -4.857, -4.948]) {
    for (let j = 0; j < 31; j++) {
      const x = -.898 + (j - 15) * .094;
      top(k.paving, x - .023, x + .023, z - .023, z + .023, plaza + .027, f);
    }
  }
  for (const x of [handrail, -r + .176]) banister(k, f, x, false, dark);
  for (const x of [escalator + .077, r - .193]) banister(k, f, x, true, dark);
  for (let i = 0; i < 5; i++)
    top(k.paving, -r + .177, r - .177, -.247 + .063 * i, -.219 + .063 * i, plaza + .034, f);

  panel(k.granite, 0, (bottom + stationRoof) / 2, .073 - d, stationWidth, stationRoof - bottom, f);
  for (let j = 0; j < 6; j++)
    panel(k.steel, 0, .534 + .587 * j, .085 - d, stationWidth, .013, f);
  for (let j = -2; j <= 2; j++)
    panel(k.steel, j * 1.098, 2.238, .091 - d, .013, 3.611, f);
  box(dark, -.337, 2.322, .16 - d, 2.757, 1.756, .118, f);
  panel(enamel, -.337, 2.322, .234 - d, 2.672, 1.67, f);
  for (let i = 0; i < 5; i++) {
    const r = .222 + .097 * i;
    const point = (j: number) => f(-.547 + r * Math.cos(Math.PI * j / 12),
      2.322 + r * Math.sin(Math.PI * j / 12), .251 - d);
    for (let j = 0; j < 24; j++) k.paving.strut(point(j), point(j + 1), .013, 4);
  }
  for (const s of both)
    panel(k.paving, -.322 + 1.159 * s, 2.322, .26 - d, .071, 1.281, f);
}
