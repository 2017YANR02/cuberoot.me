import type { Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { block, counterclockwise, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { box, cap } from './space-shanghai-bund-bfc-kit';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

export const grade = .21;
// Local zero on the lot is 35 cm above cityGround. Cast each load-bearing
// footprint below that plane, independent of the streamed street furniture.
export const foundationBottom = -.424;

// Clockwise on a north-up map. Start with the short end across the north of
// these four-sided lots, so [1, 2] faces the river and [3, 0] the old city.
export function riverLot(plan: Plan) {
  const ring = counterclockwise(plan);
  const ne = ring.reduce((k, p, i) => p[1] < ring[k][1] ? i : k, 0);
  return ring.map((_, i) => ring[(ne + i + ring.length - 1) % ring.length]);
}

export function office(name: string, anchor: Point, lots: Lot, material: MaterialFactory,
  font: Font, stone: number, glazing: number) {
  const { g, finish, group, outline } = block(name, anchor, lots, material);
  const all: Members[] = [];
  const add = (m: Material) => {
    const batch = new Members(g, m);
    all.push(batch);
    return batch;
  };
  const pier = add(exteriorFinish(finish('Honed stone', stone, .08, .67, .062), 'cladding'));
  const frame = add(exteriorFinish(finish('Satin profiles', 0xa8b2b8, .52, .32, .061), 'aluminium'));
  const dark = add(finish('Graphite reveals', 0x1e2a34, .46, .32, .024));
  const plant = add(exteriorFinish(finish('Service louvers', 0x586369, .34, .48, .042), 'louvre'));
  const roof = add(finish('Roof membrane', 0x898a85, .05, .81, .052));
  const glass = add(curtain(finish('Insulated glazing', glazing, .28, .21, .001), 'laminate'));
  const lobby = add(curtain(finish('Lobby glazing', 0x4c6574, .23, .19, .001), 'entrance'));
  const warm = add(finish('Recess lights', 0xffdeac, .12, .39, 1.22));
  const sign = (f: Face, m: Members, text: string, u: number, y: number, d: number, w: number, h: number) =>
    printSign(g, f, font, text, [u, y, d], w, h, m.material);
  const slab = (ring: Plan, y: number, height: number, m: Members) =>
    g.extrude({ points: ring }, y, height, m.material);
  const foundation = (ring: Plan, top: number, m: Members) =>
    slab(ring, foundationBottom, top - foundationBottom, m);
  const pavingBlock = (f: Face, m: Members, u: number, top: number, d: number, w: number, depth: number) =>
    box(f, m, u, (foundationBottom + top) / 2, d, w, top - foundationBottom, depth);

  // Keep the regular curtain mullions above the door heads. Each entry
  // gets its own jamb and hardware in the space below the transom.
  function transom(f: Face, x: number, d: number, top: number, atDoor: boolean) {
    const bottom = atDoor ? grade + 3.655 : grade;
    cap(f, dark, x, (bottom + top) / 2, d + .062, .104, top - bottom, .147);
  }

  // Glazed entry bays and metal jambs sit inside the ground floor setback.
  // Keep the sill and pavers just above the existing site surface.
  function entrance(f: Face, u: number, d: number, width: number) {
    const y = grade + .093;
    pavingBlock(f, pier, u, y, d + 2.17, width + .82, 5.11);
    box(f, frame, u, y + 3.44, d + .147, width + .21, .286, .456);
    box(f, warm, u, y + 3.34, d + .378, width, .045, .018);
    const doors = 2 * Math.round(width / 2.56);
    for (let i = 0; i <= doors; i++) {
      const x = u + width * (i / doors - .5);
      const jamb = i === 0 || i === doors;
      box(f, frame, x, y + 1.65, d + .089, jamb ? .28 : .089, 3.3, jamb ? .42 : .133);
      if (i % 2) for (const s of [-1, 1])
        frame.strut(f(x + s * .15, y + .82, d + .19), f(x + s * .15, y + 1.76, d + .19), .056);
    }
    sheet(lobby, f, y, y + 3.3, u - width / 2, u + width / 2, d + .043, 0, 0, doors, 1);
  }

  let panes: Members | undefined;
  const clear = () => panes ??= add(architecturalGlass(finish('Laminated glass', 0x83adae, .29, .19, .001)));
  function canopy(f: Face, u: number, d: number, width: number, y: number, depth: number, bays: number) {
    box(f, clear(), u, y, d + depth / 2, width, .078, depth);
    box(f, frame, u, y - .082, d + depth, width + .096, .16, .112);
    for (let j = 0; j <= bays; j++) {
      const x = u + width * (j / bays - .5);
      box(f, frame, x, y - .16, d + depth / 2, .118, .222, depth);
      if (j % 2 === 0) frame.strut(f(x, y + 2.56, d), f(x, y, d + depth * .87), .068, 6);
    }
  }

  // A shallow curb, an inset grille and two rails distinguish a bank of
  // air handlers from the taller, enclosed lift and stair overruns.
  function cooling(f: Face, u: number, d: number, y: number, n: number, w = 3.45) {
    const span = w * n;
    box(f, roof, u, y + .21, d, span + .46, .42, 4.67);
    for (let i = 0; i < n; i++) {
      const x = u + w * (i - (n - 1) / 2);
      box(f, plant, x, y + 1.27, d, w - .21, 1.72, 4.12);
      box(f, dark, x, y + 2.13, d, w - .59, .13, 3.71);
      for (const a of [-1, 0, 1]) box(f, frame, x, y + 2.22, d + a * .96, w - .4, .088, .091);
    }
    for (const s of [-1, 1]) box(f, frame, u, y + .88, d + s * 2.13, span, .146, .216);
  }

  const hedge = () => add(bedding(finish('Clipped privet', 0x46643a, .041, .89, .064)));
  const complete = () => {
    all.forEach(m => m.flush());
    return group();
  };
  return { g, finish, add, outline, pier, frame, dark, plant, roof, glass, lobby, warm, sign, slab,
    foundation, pavingBlock, entrance, transom, canopy, clear, cooling, hedge, complete };
}

export type Office = ReturnType<typeof office>;
