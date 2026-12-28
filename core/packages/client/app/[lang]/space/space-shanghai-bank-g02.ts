import { between, block, front, length, localFace, panel, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { inset, up } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';

// CCTN's 1F / 3F / 9F drawings, north elevation and Yao Li's river view.
// https://www.openstreetmap.org/relation/14895239
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// https://m.fx361.com/news/2021/0415/20110165.html
// https://www.forcitis.com/case/office-hotel/201
// The five polygons have the same relation ID. A map keyed only by ID
// would select another petal. Keep the north-west ring in survey metres
// about its original anchor, with both round returns tangent to the flats.
const origin: Point = [-3099, 8901];
const pitch = 4.5;
const street: Plan = [[-37, 1.69], [12.33, -16.96], [19.1, 2.9], [5.3, 20.2], [-25.49, 20]];
const gallery: Plan = [[-47.94, 4.87], [11.87, -17.73], [19.9, 2.5], [5.3, 20.2], [-25.8, 20.1], [-38.71, 18.47]];

function arc(a: Point, pole: Point, b: Point, count = 7): Plan {
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    return between(between(a, pole, t), between(pole, b, t), t);
  });
}

// Common inner corner and fixed court facade. The west-facing point
// moves out by just over 9 m between the third and ninth floors.
function petal(spread: number): Plan {
  const p = (a: Point, b: Point) => between(a, b, spread);
  return [
    p([-8.88, -4.24], [-15.6, -10.5]),
    ...arc(p([3.1, -12.15], [4.2, -16.2]), p([11.8, -17.9], [13.4, -18.85]), p([15.6, -10], [15.5, -12.6])),
    [19.9, 2.5], [5.3, 20.2],
    ...arc(p([-6.88, 20.1], [-12.2, 20.1]), p([-17.6, 20], [-17.64, 20.08]), p([-13.82, 9.21], [-17.2, 13.5])),
  ];
}

export const bankG02: ShanghaiSite = {
  key: 'bankG02',
  ways: ['relation/14895239'],
  build(lots, material) {
    const { g, finish, group } = block('Junkang Financial Plaza northwest', origin, lots, material);
    g.group.position.y = -.44;
    const m = {
      office: new Members(g, curtain(finish('Recessed bays', 0x476675, .36, .21, .008), 'laminate')),
      clear: new Members(g, architecturalGlass(finish('Low iron glass', 0x98b6bf, .22, .16, .002))),
      champagne: new Members(g, exteriorFinish(finish('Sunshades', 0xd6c5a9, .46, .37, .074), 'aluminium')),
      tube: new Members(g, finish('Round stanchions', 0xa59b8d, .58, .31, .073)),
      recess: new Members(g, finish('Shadow boxes', 0x233c49, .26, .37, .022)),
      lining: new Members(g, finish('Office screens', 0xb0afa1, .08, .53, .39)),
      led: new Members(g, finish('Concealed strips', 0xffdfae, .11, .31, 1.57)),
      stone: new Members(g, exteriorFinish(finish('River terrace', 0xa19e94, .07, .66, .019), 'terrace')),
      garden: new Members(g, finish('Terrace planting', 0x596e44, .02, .83, .009)),
    };
    function slab(mat: Members, ring: Plan, low: number, high: number) {
      g.extrude({ points: ring }, low, high - low, mat.material);
    }
    function band(mat: Members, ring: Plan, low: number, high: number) {
      ring.forEach((a, i) => {
        const b = ring[(i + 1) % ring.length];
        mat.quad(up(a, low), up(a, high), up(b, high), up(b, low));
      });
    }
    function box(mat: Members, f: Face, u: number, y: number, z: number, w: number, h: number, d: number) {
      panel(g, f, [w, h, d], [u, y, z], mat.material);
    }

    // Set the inner glazing behind the full-height outer glass. Alternate
    // 2.2 and 0.8 m panes on the straight runs. Each curved segment has
    // just one pane, avoiding pinched modules near the abutting bridge.
    function glazing(ring: Plan, floor: number, low: number, high: number, podium = false) {
      const back = inset(ring, podium ? 1.41 : .82);
      band(m.clear, ring, low, high);
      let bay = 0;
      ring.forEach((a, i) => {
        const j = (i + 1) % ring.length, b = ring[j], w = length(a, b);
        const flat = w > 5;
        const count = flat ? Math.max(1, Math.round(w / 3)) : 1;
        const face = front(a, b);
        for (let k = 0; k < count; k++) {
          const u = k / count, v = (k + 1) / count;
          const split = flat ? u + (v - u) * 2.2 / 3 : v;
          const pane = (t: number, end: number) => {
            const left = between(back[i], back[j], t), right = between(back[i], back[j], end);
            m.office.quad(up(left, low), up(left, high), up(right, high), up(right, low),
              bay, floor, bay + 1, floor + 1);
            bay++;
          };
          pane(u, split);
          if (flat) {
            pane(split, v);
            const x = (.5 - split) * w;
            m.tube.quad(face(x - .031, low, .032), face(x + .031, low, .032),
              face(x + .031, high, .032), face(x - .031, high, .032));
          }
          const x = (.5 - u) * w, rail = podium ? .054 : .146;
          m.tube.strut(face(x, low, rail), face(x, high, rail), podium ? .12 : .092, 6);
          if (!flat) continue;
          const mid = (.5 - (u + split) / 2) * w, width = (split - u) * w;
          // Keep office lights in groups and place blinds behind selected
          // lights. The recessed curtains are visible in grazing views.
          const suite = ((Math.floor(k / 3) + 5) * (floor * 17 + 1) + 7 * i + floor * floor) % 13;
          if (suite < 4 || (podium && suite < 8)) {
            const drop = .29 + suite * .21 + .16 * Math.cos(k * 1.3);
            const h = high - drop;
            m.lining.quad(face(mid - width * .47, h, -.57), face(mid + width * .47, h, -.57),
              face(mid + width * .47, high, -.57), face(mid - width * .47, high, -.57));
          }
          if (suite === 0 || suite === 4 || suite === 9 || (podium && k % 2 === 0)) {
            const h = high - .36;
            m.led.quad(face(mid - .66, h, -.48), face(mid + .66, h, -.48),
              face(mid + .66, h + .062, -.48), face(mid - .66, h + .062, -.48));
          }
        }
      });
    }

    // The projecting upper retail floor overhangs the corner court.
    // The stone apron continues down below the adjacent pavement.
    slab(m.stone, inset(street, -1.04), -.72, 0);
    slab(m.recess, inset(street, -.13), 0, .17);
    glazing(street, 0, .17, 4.08, true);
    slab(m.champagne, inset(gallery, -.21), 4.08, 4.59);
    glazing(gallery, 1, 4.59, 8.46, true);
    slab(m.champagne, inset(gallery, -.27), 8.46, 9.03);
    slab(m.stone, inset(gallery, .16), 9.03, 9.11);
    band(m.clear, gallery, 9.03, 10.49);
    for (const [i, a] of gallery.entries()) {
      const b = gallery[(i + 1) % gallery.length];
      m.tube.strut(up(a, 10.46), up(b, 10.46), .065);
      m.champagne.strut(up(a, 9.23), up(b, 9.23), .39, 4, .2);
      m.champagne.strut(up(a, 6.47), up(b, 6.47), .29, 4, .67);
    }
    // The long planted roof splits around a paved terrace. Its low hedge
    // follows the angled edge above the open ground-floor corner.
    const bed: Plan = [[-45.5, 5.51], [-10.58, -7.61], [-16.8, 7.16], [-28, 6.03], [-31, 9.7], [-26, 15.93], [-37.62, 17.16]];
    slab(m.garden, bed, 9.11, 9.29);
    for (const [start, end] of [[0, 1], [6, 0], [5, 6]]) {
      const a = bed[start], b = bed[end], count = Math.round(length(a, b) / 1.24);
      const f = front(a, b);
      for (let j = 0; j < count; j++) {
        const h = .35 + .082 * Math.cos(j * 3.17 + start) + .16 * Math.cos(j * .48);
        box(m.garden, f, (.5 - (j + .5) / count) * length(a, b), 9.29 + h / 2, -.53, length(a, b) / count - .012, h, .92);
      }
    }
    for (const [x, z] of [[-36.4, 2.9], [-32.2, 10.3], [-27.7, 17.6]] as Plan) {
      m.champagne.strut([x, -.64, z], [x, 4.08, z], .55, 8);
    }
    // Two glazed portals. The office entrance looks diagonally into the
    // courtyard, the shop faces the northern street under the long eave.
    function portal(f: Face, u: number) {
      box(m.champagne, f, u, 3.73, 1.28, 7.6, .27, 2.91);
      box(m.led, f, u, 3.577, 2.32, 6.84, .04, .12);
      for (const s of [-1, 1]) {
        box(m.tube, f, u + s * 3.52, 1.8, 1.89, .24, 3.6, .26);
        box(m.clear, f, u + s * 1.77, 1.78, .65, .045, 3.55, 1.3);
        box(m.tube, f, u + s * 1.77, 1.78, 1.3, .093, 3.55, .092);
        box(m.tube, f, u + s * .15, 1.36, 1.46, .049, 1.46, .084);
        for (const h of [.75, 1.97]) box(m.tube, f, u + s * .15, h, 1.39, .04, .04, .17);
      }
      box(m.clear, f, u, 1.77, 1.31, 3.47, 3.54, .043);
      box(m.tube, f, u, 3.08, 1.36, 3.48, .089, .084);
      for (let i = 0; i < 3; i++) box(m.stone, f, u, -.37 - i * .085, 1.91 + i * .42, 8.45, .74 - i * .17, 2.12);
    }
    portal(front(street[2], street[3]), -1);
    portal(front(street[0], street[1]), 5.6);

    // An opaque floor edge separates the twin perforated aluminium
    // sunshades. The slab reaches the NEXT floor's glass at each step.
    const spread = [0, .08, .28, .56, .8, .95, 1, 1];
    const rings = spread.map(petal);
    rings.forEach((ring, i) => {
      const y = 9 + pitch * i, top = y + pitch;
      const above = rings[i + 1] ?? ring;
      glazing(ring, i + 2, i ? y + .15 : 9.03, top - .71);
      slab(m.champagne, inset(ring, -.68), top - .71, top - .568);
      band(m.recess, inset(ring, -.03), top - .568, top - .115);
      slab(m.champagne, inset(above, -.57), top - .115, top + .15);
      band(m.led, inset(ring, -.59), top - .744, top - .71);
    });

    // The bridge towards the north-east tower has a concave outside
    // elevation. Its end sections follow the two different facade angles.
    const west: Point = [17.61, -5.35], east: Point = [23.83, -14.35];
    function bridge(bottom: number, levels: number) {
      const end = (p: Point, s: number, depth: number): Point =>
        [p[0] + s * 1.57 + depth * .96, p[1] + s * 5.3 - depth * .28];
      // The north end of the second-storey plate is inset by more
      // than a metre from the upper curtain line at this crossing.
      const a = end(west, -1, levels === 1 ? -2.84 : -.97), b = end(east, -1, .62);
      const c = end(east, 1, .62), d = end(west, 1, levels === 1 ? -1.78 : -.97);
      const middle = between(a, b, .5);
      const outer = arc(a, [middle[0] + 1.08, middle[1] + 1.37], b, 6);
      const plan = [...outer, c, d];
      slab(m.champagne, plan, bottom - .48, bottom + .15);
      const top = bottom + levels * pitch;
      for (let level = 0; level < levels; level++) {
        const y = bottom + level * pitch;
        const wall = (p: Point, q: Point, index: number) => {
          const bays = Math.max(1, Math.round(length(p, q) / 1.48));
          m.office.quad(up(p, y + .15), up(p, y + pitch - .15), up(q, y + pitch - .15), up(q, y + .15),
            index, level + 15, index + bays, level + 16);
          for (let j = 0; j < bays; j++) {
            const at = between(p, q, j / bays);
            m.tube.strut(up(at, y + .15), up(at, y + pitch - .15), .079);
          }
        };
        for (let i = 1; i < outer.length; i++) wall(outer[i - 1], outer[i], i);
        wall(c, d, 22);
        slab(m.champagne, plan, y + pitch - .15, y + pitch + .15);
      }
      slab(m.garden, inset(plan, .61), top + .15, top + .28);
      band(m.clear, inset(plan, .14), top + .15, top + 1.31);
    }
    bridge(4.5, 1);
    bridge(31.5, 3);

    // Top of frame +47.90, headhouse +49.85. The service runs behind
    // the open roof frame are inferred from the aerial, not surveyed.
    const roof = rings[7], rail = inset(roof, .37);
    band(m.clear, rail, 45.15, 46.44);
    const crown = inset(roof, .25);
    slab(m.stone, inset(roof, .84), 45.15, 45.24);
    crown.forEach((a, i) => {
      const b = crown[(i + 1) % crown.length];
      m.champagne.strut(up(a, 46.41), up(b, 46.41), .13, 4, .22);
      m.champagne.strut(up(a, 47.74), up(b, 47.74), .45, 4, .32);
      const n = Math.ceil(length(a, b) / 4.68);
      for (let j = 0; j < n; j++) {
        const pt = between(a, b, j / n);
        m.tube.strut(up(pt, 45.15), up(pt, 47.73), .143);
      }
    });
    const core = localFace(1.22, 2.55, -.89);
    box(m.stone, core, 0, 47.45, 0, 16.72, 4.42, 9.82);
    box(m.champagne, core, 0, 49.747, 0, 16.97, .206, 10.05);
    for (const s of [-1, 1]) {
      box(m.recess, core, 1.4, 47.69, s * 4.929, 9.15, 2.25, .12);
      for (let i = 0; i < 8; i++) box(m.tube, core, 1.4, 46.7 + .279 * i, s * 5.05, 9.21, .073, .19);
      for (let i = 0; i < 4; i++) {
        const u = i * 3.12 - 4.71;
        box(m.tube, core, u, 46.04, s * 7.51, 2.77, 1.6, 2.51);
        const vent = planPoint(core, u, s * 7.51);
        slab(m.recess, Array.from({ length: 10 }, (_, j) => {
          const angle = j * Math.PI / 5;
          return [vent[0] + .87 * Math.cos(angle), vent[1] + .87 * Math.sin(angle)];
        }), 46.84, 46.97);
        for (let j = -2; j <= 2; j++) {
          const dz = .29 * j;
          box(m.tube, core, u, 46.991, s * 7.51 + dz, 2 * Math.sqrt(.84 ** 2 - dz ** 2), .06, .057);
        }
      }
    }
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
