import type { Material, Mesh } from 'three';
import { between, block, length, wall, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Hetai Rose Garden, middle slab, OSM way/612410365 inside way/1222957368.
// https://www.fang.com/xiaoqu/sh-1210000669/ (2011 photos 1301295463516
// and 1301295475999) looking across the three rows towards Tangshan Road:
// rounded western balcony ends, paired blue bays, pale tiled gables and a
// three-storey pink base. The street shops and gate belong to the south row.
// https://house.leju.com/sh/41263/xinxi/ describes three 18-storey blocks.
// Keep the map's 64 m overall envelope (20 nominal levels) including plant.
// Bay widths, landing entrances, north elevation and penthouses are estimates.
const lot = 612410365;
const anchor: Point = [-316.1, -50.9];

export const bankB02: ShanghaiSite = {
  key: 'bankB02', ways: [lot],
  build(lots, material) {
    const { g, finish, group, outline } = block('Hetai Rose Garden middle court', anchor, lots, material);
    const ring = outline(lot);
    const parcel = lots.get('way/' + lot)!;
    if (ring.length !== 4 || parcel.minHeight !== 0 || parcel.height !== 64)
      throw new Error('Check the middle row of Hetai Rose Garden');
    const [, left, right] = ring;
    const bearing = Math.atan2(right[1] - left[1], right[0] - left[0]);
    const span = length(left, right), half = span / 2, depth = length(ring[0], left) / 2;
    const c = Math.cos(bearing), s = Math.sin(bearing);
    const footprint: Plan = ring.map(([x, z]) => [c * x + s * z, c * z - s * x]);

    const tile = finish('pale ceramic tile', 0xddd5c7, .036, .79, .07);
    const clay = finish('rose brown podium', 0xa48069, .047, .75, .052);
    const ivory = finish('white slab edges', 0xf3ebdd, .057, .65, .093);
    const iron = finish('balustrade steel', 0x354042, .42, .47, .037);
    const blue = finish('blue grey glazing', 0x547385, .28, .25, .091);
    const shade = finish('shaded windows', 0x314352, .19, .32, .063);
    const curtain = finish('drawn blinds', 0x95775d, .1, .48, .34);
    const lit = finish('evening apartments', 0xf3be88, .06, .39, .83);
    const cool = finish('landing lights', 0xc4d9de, .09, .38, .62);
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, m: Material) =>
      g.box([w, h, d], [x, y, z], m);
    const strip = (p: Plan, y: number, h: number, m: Material) =>
      wall(g, p, y, y + h, m, p, false);
    const windowTone = (level: number, col: number) => {
      const n = (Math.imul(level * 53 + col * 113 + 19, 0x5bd1e995) >>> 8) % 101;
      return n < 12 ? lit : n < 17 ? cool : n < 29 ? curtain : n < 67 ? blue : shade;
    };
    // Fold the short returns of the windows into the wall. Leave the
    // balcony floor and ceiling visible in the open, unglazed bays.
    function windowBand(x: number, z: number, y: number, w: number, h: number, out: number, m: Material) {
      const hand = Math.sign(out), a = x + hand * w / 2, b = x - hand * w / 2;
      strip([[a, z - hand * .033], [a, z + out], [b, z + out], [b, z - hand * .033]], y, h, m);
    }
    const front = depth - 1.75, back = -depth + .91;
    const floors = 18, pitch = 3.214, first = .37, roof = first + pitch * floors;
    const sill = first + 3 * pitch, attic = roof - pitch;
    const lengthX = span - .24;
    function body(y: number, top: number, xInset: number, zInset: number, m: Material) {
      box(0, (y + top) / 2, (front + back) / 2, lengthX - 2 * xInset, top - y, front - back - 2 * zInset, m);
    }
    g.extrude({ points: footprint }, 0, first, clay);
    body(first - .065, sill, 0, 0, clay);
    body(sill, attic, 0, 0, tile);
    body(attic - .081, roof, .426, .491, tile);
    for (const y of [sill, roof - 4 * pitch, attic]) {
      body(y - .117, y + .059, -.132, -.162, ivory);
      body(y + .054, y + .113, -.069, -.089, clay);
    }

    const axes = [-span / 4, 0, span / 4];
    // Four separate stacks seen across the southern court. The two end
    // rooms turn the corner around a rounded projecting bay. The two inner
    // loggias follow a shallow bow between straight bedroom window stacks.
    function balcony(i: number, floor: number, y: number) {
      const outer = i === 0 || i === 3, hand = i < 2 ? -1 : 1;
      const x = hand * (outer ? half * .794 : half / 4);
      const w = outer ? 10.95 : 7.53, a = x - w / 2, b = x + w / 2;
      const z = front - (floor === floors - 1 ? .491 : 0);
      const arc: Plan = outer
        ? [[b, depth - .31], [x, depth - .12], [a, depth - .31]]
        : [[b, depth - .29], [x + w * .23, depth + .018], [x - w * .23, depth + .018], [a, depth - .29]];
      const slab: Plan = [[b, z - .118], ...arc, [a, z - .118]];
      if (floor > 0) g.extrude({ points: slab }, y - .174, .242, ivory);
      if (floor === floors - 1) {
        const cap: Plan = slab.map(([u, v]) => [x + (u - x) * 1.025, v + .165]);
        g.extrude({ points: cap }, roof - .197, .387, ivory);
        g.extrude({ points: slab }, roof + .171, .278, tile);
      }
      // Intermittent enclosures, fine dark handrails and balcony dividers.
      const closed = (i * 13 + floor * 7) % 11 < 4;
      const frame = arc.map(([u, v]): Point => [u, v - .086]);
      const from = y + (floor ? .04 : -.026);
      const glazing = closed ? depth - .472 : z + .111;
      for (const side of [-1, 1]) {
        const u = x + side * w * .245;
        windowBand(u, z, from, w * .474, pitch - .176, glazing - z, windowTone(floor, i * 2 + (side + 1) / 2));
        windowBand(u + side * .194, glazing, from + .016, .078, pitch - .208, .037, tile);
      }
      strip(frame, from, .975, closed ? blue : shade);
      strip(arc, y + .988, .084, iron);
      strip(arc, y + .493, .045, iron);
      // Balusters follow the individual chords of the projecting handrail.
      // Their feet land just inside the white slab rather than on its rim.
      for (let j = 1; j < arc.length; j++) {
        const steps = outer ? 3 : 2;
        for (let k = 0; k < steps; k++) {
          const [u, v] = between(arc[j - 1], arc[j], (k + .5) / steps);
          const base: Plan = [[u + .032, v - .043], [u - .032, v - .043]];
          const head: Plan = [[u + .032, v + .011], [u - .032, v + .011]];
          wall(g, base, y - .016, y + 1.047, iron, head, false);
        }
      }
      // A centre post spans the full balcony depth at the top storey too.
      box(x, y + 1.56, (glazing + depth) / 2 - .068, .096, 3.201, depth - glazing + .173, tile);
      if (outer) {
        const u = x + hand * (w / 2 - 1.39);
        const nose: Plan = Array.from({ length: 7 }, (_, n) => {
          const t = n * Math.PI / 6;
          return [u + .717 * Math.cos(t), depth - .376 + .612 * Math.sin(t)];
        });
        // Short, round solid parapets, with blue wraparound lights above.
        const foot = y - .056, split = y + 1.19;
        strip(nose, foot, split - foot, ivory);
        strip(nose, split, foot + pitch - split, blue);
        if (floor === floors - 1) {
          const rim: Plan = nose.map(([v, d]) => [u + (v - u) * 1.037, d + .035]);
          g.extrude({ points: rim }, roof - .194, .382, ivory);
          g.extrude({ points: nose }, roof + .165, .282, tile);
        }
      }
    }

    // Narrow blue box windows flank the larger balcony openings. Stagger
    // condensers down the reveals, leaving room for the pipes behind them.
    function bedroom(x: number, y: number, f: number, side: number, bay: number) {
      const z = front + .325;
      const u = x + side * 1.49;
      windowBand(u, z, y + .731, 1.839, 2.183, .703, windowTone(f, bay + 11));
      box(u, y + .701, z + .31, 2.002, .182, .948, ivory);
      strip([[u + .064, z + .715], [u - .013, z + .715]], y + .764, 2.132, iron);
      if ((bay * 7 + f * 3) % 9 < 6 && f > 0) {
        const unit = x + side * 2.787;
        box(unit, y + 1.258, front + .577, .781, .676, .703, tile);
        windowBand(unit, front + .917, y + 1.018, .486, .481, .029, iron);
      }
    }
    for (const x of axes) {
      const top = x === 0 ? roof + .156 : roof + 1.459;
      box(x, (top + first) / 2, front - .193, 5.07, top - first, 1.055, tile);
      box(x, top - .05, front + .086, 5.577, .234, 1.94, ivory);
      box(x, top - .235, front + .215, 5.248, .156, 1.35, tile);
    }
    for (let floor = 0; floor < floors; floor++) {
      const y = first + floor * pitch;
      for (let i = 0; i < 4; i++) balcony(i, floor, y);
      for (const [j, x] of axes.entries()) {
        for (const side of [-1, 1]) bedroom(x, y, floor, side, 2 * j + (side + 1) / 2);
      }
      // End walls: two staggered service windows and a narrow ventilation
      // slot, keeping the large uninterrupted tiled panels visible.
      for (const side of [-1, 1]) {
        const x = side * (lengthX / 2 - (floor === floors - 1 ? .426 : 0));
        for (const [i, z] of [-3.172, -1.094, 1.592].entries()) {
          const w = i === 2 ? .47 : 1.263;
          const l = z - side * w / 2, r = z + side * w / 2;
          strip([[x - side * .027, l], [x + side * .055, l], [x + side * .055, r], [x - side * .027, r]],
            y + .917, 1.827, i === 2 ? shade : windowTone(floor, 26 + i + side));
        }
        if (floor > 1 && (floor * 5 + side) % 7 < 3) {
          box(x + side * .222, y + .637, -3.151, .533, .636, .813, tile);
          const a = -3.151 - side * .231, b = -3.151 + side * .231;
          const inset = x + side * .473, face = x + side * .509;
          strip([[inset, a], [face, a], [face, b], [inset, b]], y + .418, .445, iron);
        }
      }
      // Windows stagger either side of each north-facing lift landing.
      const rear = back + (floor === floors - 1 ? .491 : 0);
      for (const [i, x] of axes.entries()) {
        if (floor) {
          windowBand(x, back - .731, y + .596, 1.812, 2.148, -.105, floor % 4 === i ? cool : shade);
          windowBand(x, back - .836, y + 2.198, 1.789, .084, -.058, ivory);
        }
        for (const side of [-1, 1]) {
          const u = x + side * 4.563;
          windowBand(u, rear, y + .856, 2.586, 1.871, -.271, windowTone(floor, 43 + i * 2 + side));
          windowBand(u + side * .414, rear - .271, y + .864, .095, 1.857, -.037, tile);
        }
      }
      for (const end of [-1, 1]) windowBand(end * 24.517, rear, y + .762, 3.272, 2.015, -.45, windowTone(floor, 49 + end));
    }

    // The lift cores rise through the set-back floor. A shallow stone
    // entrance porch on the court side sits directly on the plinth.
    for (const [i, x] of axes.entries()) {
      const top = parcel.height! - (i === 1 ? .216 : 1.046);
      const z = back - .75;
      box(x, (roof + first) / 2, back + .097, 4.29, roof - first + .082, 1.694, tile);
      box(x, 1.867, z - .043, 3.264, 3.045, .176, iron);
      for (const sign of [-1, 1]) {
        box(x + sign * .695, 1.866, z - .137, 1.288, 2.731, .079, blue);
        box(x + sign * 1.658, 1.886, z - .183, .31, 3.076, .504, clay);
        box(x + sign * .174, 1.774, z - .202, .051, .724, .095, ivory);
      }
      box(x, 3.46, z - .492, 4.089, .269, 1.344, tile);
      box(x, 3.402, z - 1.165, 3.627, .074, .085, lit);
      box(x, 3.005, z - .154, 2.749, .383, .126, cool);
      box(x, .285, z - .729, 3.592, .253, 1.645, clay);
      box(x, .147, z - 1.693, 3.853, .294, .479, tile);
      box(x, (top + roof) / 2 - .224, back + 2.561, 5.481, top - roof + .448, 5.909, tile);
      box(x, top + .068, back + 2.571, 5.935, .296, 6.37, ivory);
      for (let j = 0; j < 5; j++) {
        box(x, top - .572 - .251 * j, back + 5.514, 3.998, .133, .163, iron);
      }
      // Twin roof ventilators with offset covers.
      for (const sign of [-1, 1]) {
        box(x + sign * 1.368, roof + .85, .918, 2.075, 1.655, 2.574, clay);
        box(x + sign * 1.368, roof + 1.707, .918, 2.252, .189, 2.841, ivory);
      }
    }
    body(roof - .132, roof + .182, -.105, -.862, ivory);
    body(roof + .158, roof + .302, .136, -.492, tile);
    for (const side of [-1, 1]) {
      const x = side * (half - .316);
      box(x, roof + .474, -.334, .216, .563, 15.627, tile);
      box(x, roof + .759, -.334, .327, .105, 15.796, ivory);
      // Drainage and the narrow vertical rebate between the service windows.
      for (const d of [back + .412, front - .337])
        box(side * (lengthX / 2 + .045), attic / 2, d, .129, attic - .093, .152, ivory);
      box(side * (lengthX / 2 + .089), attic / 2 + .102, -2.091, .252, attic - .102, .414, tile);
    }
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(-bearing);
    return result;
  },
};
