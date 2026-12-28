import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import type { MaterialFactory } from './space-shanghai-geometry';
import { block, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { regentGlass, architecturalGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import { tau, towerCentre } from './space-shanghai-tower-layout';

// Room coordinates, in metres. x runs back from the west window towards
// the lift, z runs south. y=0 is the top of the existing 121F floor.
export const slab = 561.25;
export const origin: Point = [-25.76, 11.80];
export const finishY = .032;
export const riser = .18, tread = .278, steps = 24;
export const upper = finishY + riser * steps;
export const run = (steps - 1) * tread;
export const climb = localFace(8.65, 1.33, -Math.acos(.68));
export const west = localFace(0, 0, Math.PI / 2);
export const east = localFace(0, 0, -Math.PI / 2);
export const fromTower = ([x, z]: Point, height = 0): Vec3 => [x - origin[0], height, z - origin[1]];
export const absolutePlan = ([x, , z]: Vec3): Point => [x, z];
export const lift = ([x, y, z]: Vec3, dy: number): Vec3 => [x, y + dy, z];
export const mid = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t,
];

export function skyboxKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shanghai Tower Sky Box', [towerCentre[0] + origin[0], towerCentre[1] + origin[1]], lots, material);
  const { g, finish } = site;
  g.group.position.y += slab;
  const film = (name: string, color: number) => galleryLight(finish(name, color, .11, .41, .256));
  const m = {
    glass: regentGlass(finish('clear sight glass', 0xbfd6d7, .12, .168)),
    laminate: architecturalGlass(finish('walkable laminated panes', 0x82989e, .224, .22)),
    frame: finish('brushed aluminium', 0xadafae, .48, .333, .122),
    silver: finish('polished nickel', 0xdfddd7, .67, .201, .241),
    iron: finish('graphite steel', 0x354247, .422, .34, .146),
    soot: finish('black gaskets', 0x141a21, .261, .518, .102),
    chair: finish('ink blue seat shells', 0x17232b, .112, .383, .153),
    stone: finish('pearl limestone', 0xc7bba9, .143, .38, .173),
    taupe: finish('warm grey panels', 0x77665f, .189, .392, .161),
    linen: finish('ivory linen', 0xf0e7d7, .018, .845, .123),
    pearl: finish('glazed china', 0xfaf6ec, .076, .203, .192),
    gold: finish('champagne woven rims', 0xc3a47e, .318, .385, .223),
    leaf: finish('cut stems', 0x466231, .031, .59, .102),
    pink: finish('blush petals', 0xeeb1c6, .018, .641, .22),
    crimson: finish('rose heart', 0x9a2350, .022, .468, .18),
    pad: finish('ochre walkway', 0xafa55a, .045, .786, .065),
    spot: galleryLight(finish('warm downlights', 0xffedc8, .02, .422, 1.58)),
    fascia: [
      film('ultraviolet film', 0x5238a0), film('blue film', 0x2458b9),
      film('lagoon film', 0x2e9acc), film('jade film', 0x65b9b2),
      film('saffron film', 0xf1b546), film('tangerine film', 0xed7c3a),
      film('raspberry film', 0xcb345b), film('orchid film', 0xad5695),
    ],
  };
  const parts = new Map<THREE.Material, Members>();
  function pen(paint: THREE.Material) {
    let part = parts.get(paint);
    if (!part) {
      part = new Members(g, paint);
      parts.set(paint, part);
    }
    return part;
  }
  function group() {
    for (const part of parts.values()) part.flush();
    return site.group();
  }
  function box(size: Vec3, at: Vec3, paint: THREE.Material, f?: Face) {
    const [w, h, d] = size.map(x => x / 2), [x, y, z] = at;
    const p = (u: number, v: number, r: number): Vec3 =>
      f ? f(x + u * w, y + v * h, z + r * d) : [x + u * w, y + v * h, z + r * d];
    const q = pen(paint);
    for (const s of [-1, 1]) {
      q.quad(p(-s, -1, s), p(s, -1, s), p(s, 1, s), p(-s, 1, s));
      q.quad(p(s, -1, s), p(s, -1, -s), p(s, 1, -s), p(s, 1, s));
      q.quad(p(-1, s, s), p(1, s, s), p(1, s, -s), p(-1, s, -s));
    }
  }
  // Parallel circular sections produce polished rims, foot rings and
  // thin glass vessels. Axis endpoints use fans, never collapsed quads.
  function lathe(center: Vec3, path: Point[], paint: THREE.Material, n = 18, stretch = 1) {
    const q = pen(paint), [x, y, z] = center;
    const ring = path.map(([r, h]) => Array.from({ length: n }, (_, i): Vec3 =>
      [x + r * Math.cos(i * tau / n), y + h, z - r * stretch * Math.sin(i * tau / n)]));
    for (let j = 1; j < path.length; j++) {
      const a = ring[j - 1], b = ring[j];
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        if (path[j - 1][0]) q.triangle(a[i], a[k], b[k]);
        if (path[j][0]) q.triangle(a[i], b[k], b[i]);
      }
    }
  }
  function net(paint: THREE.Material, nx: number, ny: number, p: (u: number, v: number) => Vec3) {
    const q = pen(paint);
    let a = Array.from({ length: nx + 1 }, (_, i) => p(i / nx, 0));
    for (let j = 1; j <= ny; j++) {
      const b = Array.from({ length: nx + 1 }, (_, i) => p(i / nx, j / ny));
      for (let i = 0; i < nx; i++) q.quad(a[i], a[i + 1], b[i + 1], b[i], i / nx, j / ny, (i + 1) / nx, (j - 1) / ny);
      a = b;
    }
  }
  function light(point: Vec3, r = .065) {
    lathe(point, [[0, -.019], [r * .69, -.019], [r * .88, -.015], [r, -.009], [r, .01]], m.frame, 14);
    lathe(point, [[0, -.021], [r * .724, -.021], [r * .75, -.017]], m.spot, 14);
  }
  function text(f: Face, label: string, at: Vec3, width: number, height: number, paint: THREE.Material) {
    for (const ch of label) if (!font.data.glyphs[ch]) throw Error('Missing Sky Box glyph ' + ch);
    const geo = new THREE.ShapeGeometry(font.generateShapes(label, 1), 3);
    geo.computeBoundingBox();
    const bb = geo.boundingBox!, size = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3());
    const p = geo.getAttribute('position'), ix = geo.index!, q = pen(paint);
    const xy = (i: number): Point => [(p.getX(ix.getX(i)) - ctr.x) * width / size.x,
      (p.getY(ix.getX(i)) - ctr.y) * height / size.y];
    const pt = ([u, h]: Point) => f(at[0] + u, at[1] + h, at[2]);
    for (let j = 0; j < ix.count; j += 3) {
      const a = xy(j), b = xy(j + 1), c = xy(j + 2);
      if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) > 2e-8)
        q.triangle(pt(a), pt(b), pt(c));
    }
    geo.dispose();
  }
  return { m, g, pen, box, net, lathe, text, light, group };
}

export type SkyKit = ReturnType<typeof skyboxKit>;
