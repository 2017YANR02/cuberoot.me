import * as THREE from 'three';
import { localFace, panel, planPoint, ribbon, roundedPlan, wall, type Plan, type Point } from './space-shanghai-block';
import { atHeight, both, loop, printFace, type Magnolia } from './space-shanghai-white-magnolia-kit';

// Studio MH's 2025 conversion of the helipad. The two stair runs replace
// short arcs at opposite edges of the disc. The cantilever faces Lujiazui.
const deck = 319.72;
const radius = 13.38;
const heading = -.596;
const f = localFace(0, 0, heading);
const step = Math.PI / 48;
const chord = radius * Math.cos(6 * step);
const end = radius * Math.sin(6 * step);
const nose = radius * Math.cos(4 * step);
const half = radius * Math.sin(4 * step);
const lip = nose + 1.78;
const bottom = deck - 3.85, pitch = .34, run = pitch * 22;
const start = -run / 2, stop = run / 2;
// Both levels of the handrail and the glass lookout's framing follow
// the exact construction lines of the original helipad conversion.
export const magnoliaStageGrid = { f, deck, chord, bottom, start, stop, nose, lip, half } as const;
const project = (x: number, z: number) => planPoint(f, x, z);
const arc = (i: number, r = radius) => project(r * Math.cos(i * step), r * Math.sin(i * step));
const circle = (r: number): Plan => Array.from({ length: 96 }, (_, i) => arc(i, r));
const arcFrom = (i: number, j: number): Plan => Array.from({ length: j - i + 1 }, (_, k) => arc(i + k));

function access({ g, m }: Magnolia, side: number) {
  const x = (chord + .92) * side;
  // Wide landing at the top lets visitors turn and join the outer ring.
  const box = (u: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) =>
    panel(g, f, [w, h, d], [u * side, y, z * side], mat);
  const landing = (end - stop) / 2;
  box(chord + .92, deck - .132, stop + landing, 1.84, .264, 2 * landing, m.stage);
  box(chord + .92, bottom - .13, start - landing, 1.84, .26, 2 * landing, m.stage);
  for (let i = 0; i < 22; i++) {
    const rise = bottom + (i + 1) * .175, z = start + (i + .5) * pitch;
    box(chord + .92, rise - .105, z, 1.8, .21, pitch + .005, m.stage);
    box(chord + .92, rise + .002, z - .143, 1.76, .006, .018, m.stair);
  }
  for (const offset of [.048, 1.79]) {
    const u = (chord + offset) * side;
    const top = offset < 1 ? 1.12 : 1.55;
    const points = (dy: number) => [f(u, bottom + dy, -end * side), f(u, bottom + dy, start * side),
      f(u, deck + dy, stop * side), f(u, deck + dy, end * side)];
    if (offset < 1) {
      // The disc is open at the upper landing only.
      box(chord + offset, deck + .59, (stop - end) / 2, .11, 1.18, end + stop, m.stage);
      box(chord + offset, deck + 1.187, (stop - end) / 2, .13, .032, end + stop, m.stair);
    } else {
      ribbon(g, points(-.35), points(top), m.stair);
      const rim = points(top);
      for (let j = 1; j < rim.length; j++) g.beam(rim[j-1], rim[j], .086, m.stage);
      for (let i = 0; i <= 16; i++) {
        const z = start + run * i / 16, y = bottom + 3.85 * i / 16;
        box(chord + offset, y + .62, z, .09, 1.91, .054, m.stage);
      }
    }
    const rail = points(.92);
    const skirt = points(-.14);
    for (let i = 1; i < rail.length; i++) {
      if (offset > 1 || i === 2) g.beam(rail[i-1], rail[i], .073, m.frame);
      g.beam(skirt[i-1], skirt[i], .24, m.frame);
    }
  }
  box(chord + .92, deck + .61, end, 1.84, 1.22, .087, m.stage);
  box(chord + .92, bottom + 1.12, -end, 1.84, 2.24, .085, m.stage);
  box(chord - .72, bottom - .184, start - landing, 1.45, .32, 2 * landing, m.frame);
  // The external ribbons return into side portals in the roof enclosure.
  for (const z of [start, -end]) box(chord - .65, bottom + 1.2, z, 1.37, 2.46, .12, m.stage);
  box(chord - .62, bottom + 2.39, start - landing, 1.39, .12, 2 * landing, m.stair);
  const base = f(x, bottom - .27, (start - landing) * side);
  g.beam(base, f(x * .74, bottom - 2.6, (start - landing) * side), .27, m.frame);
}

// A recessed gallery joins the two lower landings around the enclosed plant.
function undercroft({ g, m }: Magnolia) {
  const pier = roundedPlan(localFace(0, 0, 0), 8.68, 8.68, 3.8, 48);
  const r = 12.15;
  const from = Math.asin(start / r), to = Math.PI - Math.asin(end / r);
  const segments = both.map(sign => Array.from({ length: 25 }, (_, i) => {
    const t = from + (to - from) * i / 24;
    return project(sign * r * Math.cos(t), sign * r * Math.sin(t));
  }));
  const ring = [...segments[0], ...segments[1]];
  wall(g, pier, 306.28, deck - .34, m.roof);
  g.extrude({ points: ring, holes: [pier] }, bottom - .312, .312, m.frame);
  for (const path of segments) {
    const edge = (dy: number) => path.map(p => atHeight(p, bottom + dy));
    wall(g, path, bottom, bottom + 1.304, m.clear, path, false);
    wall(g, path, bottom + 1.26, bottom + 1.32, m.rail, path, false);
    wall(g, path, deck - .825, deck - .39, m.roof, path, false);
    const sill = edge(.013), rail = edge(1.302);
    for (let i = 0; i < sill.length; i += 2) g.beam(sill[i], rail[i], .05, m.frame);
  }
  for (let i = 0; i < pier.length; i += 3) {
    const end = arc(i * 2, 12.44);
    const theta = Math.atan2(end[1], end[0]), edge = (x: number, h: number) =>
      atHeight([Math.cos(theta) * x, Math.sin(theta) * x], h);
    g.beam(edge(8.6, deck - 1.16), edge(12.66, deck - .36), .248, m.frame);
    g.beam(edge(8.59, bottom - 2.46), edge(11.96, bottom - .248), .21, m.frame);
  }
}

function mark({ g, m, font }: Magnolia, text: string, width: number, h: number, x: number, z: number) {
  const geo = printFace(font, text, width, h);
  // The artwork reads from the north-west side of the disc, towards Pudong.
  geo.rotateX(-Math.PI / 2).rotateY(Math.PI - heading);
  g.add(geo, m.stage, f(x, deck + .647, z));
}

export function whiteMagnoliaStage(k: Magnolia) {
  const { g, m, rod } = k;
  const a = arcFrom(6, 20), b = arcFrom(28, 42), rear = arcFrom(54, 90);
  const platform: Plan = [...a, ...b, ...rear];
  const sill = (path: Plan, posts = true) => {
    wall(g, path, deck - .018, deck + 1.49, m.clear, path, false);
    wall(g, path, deck - .21, deck + .061, m.frame, path, false);
    for (let i = 0; i < path.length; i++) {
      if (posts && i % 2 === 0) g.beam(atHeight(path[i], deck), atHeight(path[i], deck + 1.49), .015, m.rail);
      if (i) g.beam(atHeight(path[i-1], deck + .06), atHeight(path[i], deck + .06), .037, m.stage);
    }
  };
  undercroft(k);
  g.extrude({ points: platform, holes: [circle(9.8)] }, deck - .41, .403, m.frame);
  g.extrude({ points: platform.map(([x, z]): Point => [x * .9995, z * .9995]), holes: [circle(9.8)] },
    deck - .02, .02, m.opal);
  for (const arc of [a, b, rear]) sill(arc);
  for (const side of both) access(k, side);

  // A ten-pane clear lookout projects beyond the circular walk.
  const view: Plan = [project(half, nose), project(half, lip), project(-half, lip), project(-half, nose)];
  sill(view, false);
  panel(g, f, [2 * half, .071, lip - nose], [0, deck - .05, (nose + lip) / 2], m.canopy);
  for (let i = 0; i <= 5; i++) {
    const x = half * (i / 2.5 - 1);
    panel(g, f, [.06, .153, lip - nose], [x, deck - .088, (nose + lip) / 2], m.frame);
    g.beam(f(x, deck + .05, lip), f(x, deck + 1.49, lip), .014, m.rail);
  }
  for (const z of [lip, (lip + nose) / 2, nose]) panel(g, f, [2 * half, .085, .047], [0, deck - .048, z], m.frame);

  // Concentric steps are separate nosings and risers, without stacked discs
  // or hidden horizontal caps. The 16 cm rise is shared by all four steps.
  for (let i = 0; i < 4; i++) {
    const r = 9.8 - i * .44, y = deck + i * .16;
    wall(g, circle(r), i ? y : deck - .41, y + .16, m.stage);
    if (i < 3) ribbon(g, loop(circle(r).map(p => atHeight(p, y + .16))),
      loop(circle(r - .44).map(p => atHeight(p, y + .16))), m.stage);
    wall(g, circle(r + .006), y + .136, y + .153, m.stair);
  }
  g.add(new THREE.CircleGeometry(8.48, 96).rotateX(-Math.PI / 2), m.opal, [0, deck + .64, 0]);
  g.add(new THREE.RingGeometry(7.76, 7.777, 96).rotateX(-Math.PI / 2), m.rail, [0, deck + .646, 0]);
  for (let i = 0; i < 24; i++) {
    const [x, z] = arc(i * 4, 8.08);
    rod(x, z, deck + .637, deck + .65, .063, m.rail, 8);
  }
  mark(k, 'The', 4.84, 1.899, 2.061, 2.02);
  mark(k, 'Stage', 8.26, 2.523, -.31, -.325);
  panel(g, f, [.152, .006, 3.52], [4.24, deck + .648, .218], m.stage);
  // Assemble 景 from the two typeface components present in the scene.
  mark(k, '白玉兰观', 2.673, .61, .67, -2.39);
  mark(k, '日', .456, .244, -1.04, -2.211);
  mark(k, '京', .612, .333, -1.04, -2.53);
  mark(k, '台', .591, .611, -1.72, -2.39);
}
