import type { Material } from 'three';
import {
  block, front, length, offsetPoint, panel, planPoint, ribbon, wall, type Face, type Plan,
} from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// OSM way/611106093 in the Hong Kong Garden estate (way/1193997109).
// The sixteen mapped corners distinguish the two staggered wings, the
// notch facing Yuezhou Road and the shared wall with the low pool building.
// https://www.fang.com/xiaoqu/sh-1210011119/ 2011 album 1303889367289,
// 1303889369251 and 1303889373403: salmon walls, slate courses, clipped
// balconies, cream rooftop frames. https://sh.jiwu.com/loupan/173254.html
// shows the lower court. Bay spacing, returns, plant and lighting estimated
// from the estate photographs within the mapped 20 floors and 60 m height.
const way = 611106093;
const floors = 20, first = .436, step = 2.845;
const level = (n: number) => first + n * step;
const roof = level(floors);
const sides = [-1, 1];

export const bankL04: ShanghaiSite = {
  key: 'bankL04', ways: [way],
  build(lots, material) {
    const { g, group, outline, finish } = block('Hong Kong Garden Yuezhou', [-539, -664], lots, material);
    const ring = outline(way);
    const parcel = lots.get('way/' + way)!;
    if (ring.length !== 16 || parcel.height !== 60 || parcel.minHeight !== 0 || length(ring[9], ring[10]) < 15)
      throw new Error('Check the stepped Yuezhou Road footprint');

    const base = finish('salmon tile', 0xbe796a, .051, .77, .075);
    const rose = finish('pale rose render', 0xd3a497, .052, .78, .092);
    const slate = finish('blue grey bands', 0x526e79, .095, .66, .085);
    const stone = finish('cream roofwork', 0xe6dbca, .049, .71, .108);
    const edge = finish('sunlit copings', 0xf5e8ce, .131, .57, .148);
    const teal = finish('green tinted glass', 0x46686d, .28, .28, .104);
    const dark = finish('shaded recesses', 0x273940, .232, .42, .048);
    const blind = finish('drawn shades', 0x927765, .092, .44, .274);
    const amber = finish('apartment glow', 0xe4b680, .073, .37, .93);
    const pearl = finish('cool glazing', 0xa8c8cb, .084, .32, .65);
    const tone = (k: number, bay: number) => {
      const n = Math.sin((k + 7) * 74.127 + bay * 23.369) * 9147.397;
      const t = n - Math.floor(n);
      return t < .138 ? amber : t < .186 ? pearl : t < .342 ? blind : t < .656 ? dark : teal;
    };
    const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, m: Material) =>
      panel(g, f, [w, h, d], [x, y, z], m);
    // The mapped loop is clockwise. Keep the edge numbering of the source
    // when looking up the elevations, reversing it only for outward normals.
    const faces = ring.map((p, i) => front(ring[(i + 1) % ring.length], p));
    const sizes = ring.map((p, i) => length(p, ring[(i + 1) % ring.length]));
    const loop = [ring[ring.length - 1], ...ring, ring[0]];
    const offset = (d: number) => ring.map((_, i) => offsetPoint(loop, i + 1, d));
    const shared = offset(-.058);
    const foot = ring.map((p, i) => i >= 2 && i <= 5 ? shared[i] : p);
    const exterior = ring.slice().reverse();
    g.extrude({ points: foot }, 0, 6.004, base);
    // Way 611106094 is a separately owned two-storey base. Return the
    // apartment wall to its full width only above that six-metre roof.
    wall(g, foot.slice().reverse(), 6.004, 6.091, base, exterior);
    wall(g, exterior, 6.091, level(5), base);
    wall(g, exterior, level(5), level(8), slate);
    wall(g, exterior, level(8), level(14), rose);
    wall(g, exterior, level(14), level(17), slate);
    wall(g, exterior, level(17), roof, stone);
    for (const n of [5, 8, 14, 17]) {
      const y = level(n);
      g.extrude({ points: offset(.221) }, y - .118, .185, edge);
      g.extrude({ points: offset(.112) }, y + .051, .116, stone);
    }
    g.extrude({ points: offset(.358) }, roof - .193, .297, edge);
    g.extrude({ points: offset(.092) }, roof + .082, .242, stone);

    // A folded skin lets the side glazing catch the sky at a different
    // angle from the face. Points follow the facade from left to right.
    const plan = (f: Face, path: Plan): Plan => path.map(([u, z]) => planPoint(f, u, z));
    const skin = (f: Face, path: Plan, y: number, h: number, m: Material) => {
      const pts = plan(f, path).reverse();
      wall(g, pts, y, y + h, m, pts, false);
    };
    const reveal = (f: Face, x: number, y: number, w: number, h: number, d: number, m: Material, start = -.074) => {
      const a = x - w / 2, b = x + w / 2;
      skin(f, [[a, start], [a, d], [b, d], [b, start]], y, h, m);
      if (d > .11 && start < 0) {
        ribbon(g, [f(a, y + h, start), f(b, y + h, start)], [f(a, y + h, d), f(b, y + h, d)], stone);
        ribbon(g, [f(a, y, d), f(b, y, d)], [f(a, y, start), f(b, y, start)], slate);
      }
    };
    const course = (k: number) => k < 5 ? base : k < 8 ? slate : k < 14 ? rose : k < 17 ? slate : stone;

    // The southwest pair and the set-back eastern pair have a continuous
    // vertical shadow between them. Two stacks turn the angled corners.
    const bows = [
      [4, -3.005, 5.745, 1.454], [4, 3.112, 5.53, 1.454],
      [5, -1.914, 5.338, 1.239], [9, -3.23, 5.693, 1.568],
      [9, 3.23, 5.693, 1.568], [11, .463, 4.734, 1.183],
    ];
    for (const i of [4, 9]) {
      const bottom = i === 4 ? 6.032 : .218;
      box(faces[i], 0, (roof + bottom) / 2, .091, 1.183, roof - bottom, .488, dark);
    }
    for (const [b, [i, x, w, d]] of bows.entries()) {
      const f = faces[i], left = x - w / 2, right = x + w / 2;
      const chamfer = Math.min(.837, w * .145);
      function bow(inset: number): Plan {
        return [[left + inset, -.105 + inset * .32], [left + inset, d - .635 - inset],
          [left + chamfer, d - inset], [right - chamfer, d - inset],
          [right - inset, d - .635 - inset], [right - inset, -.105 + inset * .32]];
      }
      const nosing = plan(f, bow(0)), curb = bow(.073), glazing = bow(.138);
      // The pool roof also wraps the first chamfer on the next face.
      const firstBay = i === 4 || i === 5 ? 2 : 0;
      for (let k = firstBay; k < floors; k++) {
        const y = level(k);
        g.extrude({ points: nosing }, y - .089, .233, edge);
        const opened = k > 1 && (k * 5 + 3 * b) % 13 < 3;
        const colour = tone(k, b);
        skin(f, curb, y + .086, .858, opened || k % 6 !== b ? course(k) : slate);
        if (opened) {
          reveal(f, x, y + .094, w - .538, step - .164, .21, colour);
          skin(f, bow(.032), y + .92, .105, dark);
          for (const side of sides)
            box(f, x + side * (w / 2 - .327), y + step / 2, .227, .137, step, .52, stone);
        } else {
          skin(f, glazing, y + .933, step - 1.001, colour);
          for (const side of sides) {
            const u = x + side * (w - 2 * chamfer) * .251;
            const frame = colour === dark || colour === teal ? stone : dark;
            skin(f, [[u - .043, d - .11], [u + .043, d - .11]], y + .902, step - .967, frame);
          }
          if ((k + b) % 3 === 0)
            reveal(f, x, y + 2.244, w - 2 * chamfer - .132, .083, d - .088, dark, d - .172);
        }
      }
      if (i === 5) {
        // The angled wall clears the edge of the pool beyond its first metre.
        for (const n of [0, 1]) reveal(f, x + .357, level(n) + .78, w - 1.497, 1.847, .164, tone(n, 34));
      }
      g.extrude({ points: nosing }, roof - .214, .346, edge);
      g.extrude({ points: plan(f, curb) }, roof + .104, .399, stone);
    }

    // Small glazed oriels on the returns alternate with the deep balconies.
    // Slim continuous piers make the pairs readable across the river.
    const bays = [
      [3, .765, 2.671], [5, 3.005, 2.959], [6, -3.744, 2.386],
      [7, -2.489, 2.849], [7, 2.489, 2.849], [10, -2.661, 2.547],
      [12, -3.788, 2.57], [12, 3.747, 2.57],
    ];
    for (const [j, [i, x, w]] of bays.entries()) {
      const f = faces[i], bottom = i === 3 ? 6.024 : .197;
      for (const a of sides)
        box(f, x + a * (w / 2 + .067), (roof + bottom) / 2, .097, .147, roof - bottom, .299, stone);
      if (i === 7 || i === 12) {
        // Capped window stacks project above the parapet between the frames.
        box(f, x, roof - .186, .17, w + .53, 2.291, .497, stone);
        box(f, x, roof + .962, .172, w + .728, .159, .756, edge);
        reveal(f, x, roof - .613, w - .471, 1.038, .579, teal, .27);
      }
      for (let n = i === 3 ? 2 : 0; n < floors; n++) {
        const y = level(n);
        reveal(f, x, y + .594, w, 2.019, .612, tone(n, 15 + j));
        box(f, x, y + .551, .295, w + .22, .163, .829, edge);
        skin(f, [[x - .045, .636], [x + .045, .636]], y + .615, 1.952, dark);
      }
    }
    // Secondary windows follow the actual irregular returns rather than a
    // rectangular bounding box. Reserve ground-floor strips for the lobbies.
    const windows = [
      [0, 0, 3.358], [1, .053, 1.842], [2, -.483, 2.928],
      [6, .074, 1.442], [6, 3.788, 2.399], [8, .014, 2.716],
      [10, 1.714, 3.848], [12, 0, 1.374],
      [13, -8.588, 3.317], [13, -4.198, 2.346], [13, 0, 1.869],
      [13, 4.367, 2.754], [13, 8.617, 3.246], [14, 0, 3.273],
      [15, -12.771, 3.093], [15, -8.01, 3.253], [15, -4.282, 1.928],
      [15, 0, 1.959], [15, 4.327, 2.436], [15, 8.449, 3.342], [15, 12.884, 2.943],
    ];
    for (const [j, [i, x, w]] of windows.entries()) {
      const f = faces[i], landing = x === 0 && (i === 13 || i === 15);
      const projection = landing ? .494 : w > 3 ? .252 : .148;
      if (landing) {
        box(f, 0, roof / 2, .113, w + .614, roof, .397, slate);
        for (const side of sides)
          box(f, side * (w / 2 + .308), roof / 2, .289, .231, roof - .154, .446, stone);
      }
      for (let k = landing ? 1 : i === 2 ? 2 : 0; k < floors; k++) {
        const y = level(k);
        const colour = landing ? (k + i) % 3 === 1 ? pearl : teal : tone(k, j + 38);
        reveal(f, x, y + .788, w, 1.783, projection, colour);
        if (w > 3 || landing) {
          const u = x + (landing ? 0 : .418);
          reveal(f, u, y + .811, .106, 1.739, projection + .054, stone, projection - .036);
        }
        // Visible condenser runs beside the service windows on the returns.
        if ([2, 6, 10, 14].includes(i) && w > 2.5 && k > 2 && (k * 3 + j) % 7 < 4) {
          const u = x + w * .24;
          box(f, u, y + .471, .241, .904, .572, .557, stone);
          reveal(f, u, y + .247, .551, .424, .563, slate, .483);
        }
      }
    }

    // Both lift cores face inward, clear of the occupied pool roof.
    for (const i of [13, 15]) {
      const f = faces[i];
      box(f, 0, .132, .721, 4.964, .264, 1.59, stone);
      box(f, 0, 1.665, .365, 4.127, 2.954, .667, dark);
      for (const side of sides) {
        box(f, side * .812, 1.556, .701, 1.511, 2.482, .11, teal);
        box(f, side * 1.951, 1.721, .451, .411, 3.033, 1.117, stone);
      }
      box(f, 0, 2.885, .724, 3.426, .211, .121, amber);
      box(f, 0, 3.233, 1.112, 5.532, .247, 2.341, edge);
      box(f, 0, 3.127, 2.223, 5.013, .096, .195, pearl);
      box(f, 0, roof + 1.076, -4.393, 6.836, 1.817, 5.315, stone);
      box(f, 0, roof + 1.987, -4.403, 7.229, .242, 5.748, edge);
      for (let r = 0; r < 4; r++)
        box(f, 0, roof + .773 + r * .257, -1.701, 5.071, .137, .163, dark);
    }

    // Slotted concrete rooftop canopies span the two offset wings. Keep
    // the top face at the OSM height and leave real openings to the sky.
    for (const i of [4, 9]) {
      const f = faces[i], half = sizes[i] * .504;
      const top = parcel.height!;
      for (const side of sides) {
        const u = side * (half - 1.417);
        box(f, u, (roof + top) / 2, -2.399, .67, top - roof - .41, 6.833, stone);
        box(f, 0, top - .211, -2.396 + side * 3.57, half * 2, .422, .665, edge);
      }
      for (let n = -4; n <= 4; n++) {
        const x = half * n / 4.22;
        box(f, x, top - .244, -2.393, Math.abs(n) === 4 ? .587 : .283, .328, 7.109, stone);
      }
    }
    return group();
  },
};
