import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, front, length, localFace, onFace, panel, planPoint, wordmark,
  type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import gallery from './space-shanghai-jinmao-gallery.json';
import { galleryLight } from './space-shanghai-jinmao-light';
import tower from './space-shanghai-jinmao-tiers.json';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The source shell uses storey elevations above the base, in metres. Frames
// here take heights relative to the stone floor and return tower coordinates.
export const tier = tower.tiers[tower.tiers.length - 1];
export const { walk, cap } = gallery;
export const datum = tier.y[0];
export const stoneTop = .034;
export const tread = walk.y[1] - datum;
export const tau = Math.PI * 2;
export const tilt = -Math.PI / 120;
export const glazedEdges = [0, 4, 5, 9, 13];
export const gates = [{ edge: 33, cell: 6, end: 0, dir: 1 }, { edge: 55, cell: 0, end: 40, dir: -1 }];
export type Gate = typeof gates[number];

export function sample(i: number, h = 0): Point {
  const j = i % tier.base.length;
  return between(tier.base[j] as Point, tier.top[j] as Point, h / (tier.y[1] - datum));
}

export function edge(i: number, h = 0) {
  const a = sample(i, h), b = sample(i + 1, h);
  const cells = tier.cells[i % 14], span = length(a, b);
  const face = front(b, a);
  // Relative positive depth points into the hall. One u unit is a fin bay.
  const at: Face = (u, y, d) => face((u / cells - .5) * span, datum + y, d);
  return { a, b, at, span, cells, pitch: span / cells };
}

export function entrance({ edge: i, cell }: Gate): Face {
  const { at, pitch } = edge(i, tread);
  return (u, y, d) => at(cell + .5 + u / pitch, y, d);
}

export function frame(x: number, z: number, yaw = 0): Face {
  const f = localFace(x, z, yaw);
  return (u, y, d) => f(u, y + datum, d);
}

export function radial(angle: number, r: number): Face {
  return frame(r * Math.cos(angle), r * Math.sin(angle), angle - Math.PI / 2);
}

export function offset(f: Face, x: number, z: number, h = 0): Face {
  return (u, y, d = 0) => f(x + u, h + y, z + d);
}

export function circle(r: number, n = 84, start = tilt): Plan {
  return Array.from({ length: n }, (_, i) => {
    const a = start + tau * i / n;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
}

export function deckKit(lots: Lot, material: MaterialFactory, font: Font, shell = false) {
  const site = block(shell ? 'Jin Mao 88 curtain' : 'Jin Mao 88', [218, 1796], lots, material);
  const { g, finish } = site;
  const lit = (name: string, colour: number, metal: number, rough: number, power: number) =>
    galleryLight(finish(name, colour, metal, rough, power));
  const m = {
    marble: exteriorFinish(finish('Pearl marble', 0xd4c5b4, .074, .346, .34), 'marble'),
    basalt: exteriorFinish(finish('Nero marble', 0x393939, .116, .226, .359), 'marble'),
    plaster: lit('Eggshell soffits', 0xe6dfd3, .057, .664, .37),
    shadow: finish('Blackened steel', 0x262933, .42, .389, .101),
    steel: finish('Brush stainless', 0xb5bec1, .66, .273, .15),
    chrome: finish('Silver rims', 0xe1e0d8, .61, .183, .225),
    copper: lit('Champagne trim', 0xbd8752, .45, .334, .237),
    chestnut: exteriorFinish(finish('Wood veneer', 0x754531, .073, .477, .21), 'timber'),
    cream: lit('Bone enamel', 0xede1c6, .138, .331, .338),
    web: finish('Harness', 0x98c844, .045, .6, .236),
    yellow: finish('Webbing', 0xf2af38, .044, .639, .21),
    vermilion: finish('Red lacquer', 0xb42825, .222, .301, .234),
    pane: regentGlass(finish('Lookout glass', 0x576f7b, .426, .137, .001)),
    green: finish('Glass edges', 0x4c8b83, .282, .214, .104),
    blue: lit('Optical coatings', 0x25476a, .542, .121, .228),
    white: lit('Downlights', 0xffedcb, .082, .401, 1.47),
    amber: lit('Indirect lighting', 0xffc486, .142, .425, 1.25),
    slate: finish('Fluted aluminium', 0x66737a, .455, .352, .138),
    belt: finish('Rubber', 0x202123, .018, .74, .134),
  };
  const bars = new Map<THREE.Material, Members>();
  function members(mat: THREE.Material) {
    let batch = bars.get(mat);
    if (!batch) {
      batch = new Members(g, mat);
      bars.set(mat, batch);
    }
    return batch;
  }
  const box = (mat: THREE.Material, f: Face, at: Vec3, size: Vec3) => panel(g, f, size, at, mat);
  const rod = (mat: THREE.Material, a: Vec3, b: Vec3, w: number, count = 4, depth = w) =>
    members(mat).strut(a, b, w, count, depth);
  const cylinder = (mat: THREE.Material, f: Face, at: Vec3, bottom: number, top: number,
    h: number, n = 16, incline = 0) => {
    const shell = new THREE.CylinderGeometry(top, bottom, h, n);
    if (incline) shell.rotateX(incline);
    onFace(g, f, shell.translate(...at), mat);
  };
  const relief = (mat: THREE.Material, f: Face, points: Plan, depth: number, holes: Plan[] = []) => {
    const profile = (list: Plan) => list.map(([x,y]) => new THREE.Vector2(x,y));
    const shape = new THREE.Shape(profile(points));
    for (const hole of holes) shape.holes.push(new THREE.Path(profile(hole)));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    onFace(g, f, geometry.translate(0,0,-depth/2), mat);
  };
  const label = (f: Face, content: string, at: Vec3, w: number, h: number, mat: THREE.Material) =>
    wordmark(g, f, font, content, at, w, h, mat, { weight: 0, depth: .012, curveSegments: 1 });
  const ring = (mat: THREE.Material, r: number, y: number, w: number, height = w, n = 84) =>
    members(mat).chain(circle(r, n).map(([x, z]) => [x, datum + y, z]), w, 4, true, height);
  const slab = (mat: THREE.Material, points: Plan, h: number, thickness: number, hole?: Plan) =>
    g.extrude({ points, holes: hole ? [hole] : [] }, datum + h - thickness, thickness, mat);
  const pad = (mat: THREE.Material, f: Face, outline: Plan, h: number, depth: number) =>
    slab(mat, outline.map(([x, z]) => planPoint(f, x, z)), h, depth);
  function spot(f: Face, x: number, z: number, y: number, radius = .095) {
    cylinder(m.shadow, f, [x, y - .007, z], radius, radius, .025, 10);
    cylinder(m.white, f, [x, y - .02, z], radius * .71, radius * .72, .011, 10);
  }
  function finishDeck() {
    for (const batch of bars.values()) batch.flush();
    return site.group();
  }
  return { m, members, rod, box, pad, slab, ring, cylinder, relief, label, spot, finishDeck };
}
export type Deck = ReturnType<typeof deckKit>;
