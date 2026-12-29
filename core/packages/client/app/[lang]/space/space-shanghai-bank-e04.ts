import { CircleGeometry, CylinderGeometry, IcosahedronGeometry, type Material } from 'three';
import {
  between, block, counterclockwise, front, panel, planPoint, sides, type Face, type Plan,
} from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { curtain } from './space-shanghai-curtain';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { expand, fillet, pitch, rect, xyz } from './space-shanghai-qiantan-taikoo-kit';
import { Members } from './space-shanghai-tower-members';

// N1, the six-storey north end of the Wood Zone. OSM way 1206365275
// supplies the seven survey corners but assigns all four blocks 20 m.
// Swire confirms six floors here. RDI identifies N1's 40 m high point
// and the recessed continuous lighting under its white GRC ribbons.
// https://www.swirepacific.com/sc/investor-relations/updates-to-our-shareholders/press-releases/swire-properties-and-lujiazui-group-celebrate-official-opening-of-taikoo-li-qiantan
// https://litawards.com/winners/winner.php?id=1576&mode=hm
// https://www.5plusdesign.com/architecture/taikoo-li-qiantan
export const bankE04: ShanghaiSite = {
  key: 'bankE04',
  ways: [1206365275],
  build(lots, material) {
    const { g, outline, finish, group } = block('Taikoo Li Qiantan Wood Zone N1', [-2092, 10800], lots, material);
    const lot = counterclockwise(outline(1206365275));
    if (lot.length !== 7 || Math.abs(lot[0][1] + 22.9) > .12 || Math.abs(lot[5][0] + 30.6) > .12) {
      throw Error('Review the north corner of Taikoo Li Qiantan against the new footprint');
    }
    // Share the Stone Zone's street and gallery levels. The bare ground
    // outside this parcel is at -1 m. All dimensions below use L1 as zero.
    g.group.position.y = -.44;
    const use = civicFinishes(finish);
    const grc = finish('curved white GRC', 0xeae9e1, .077, .485, .121);
    const lit = finish('recessed edge light', 0xffeac4, .062, .316, 1.85);
    const windows = curtain(finish('recessed shop windows', 0x506470, .352, .204, .008), 'entrance');
    const clear = use('glass-clear'), wood = use('dark-teak'), steel = use('dark-metal');
    const pavement = use('pale-pavers'), louvre = use('vent-louvre'), foliage = use('low-shrub');
    const batches = new Map<Material, Members>();
    function batch(m: Material) {
      let builder = batches.get(m);
      if (!builder) batches.set(m, builder = new Members(g, m));
      return builder;
    }

    // The upper floors pull away from the two inner lanes. Interpolate
    // along each corner bisector before rounding to keep the street edges
    // straight. Setbacks, tangent lengths and shop divisions are estimates.
    const inner = expand(lot, -1);
    const contour = (offsets: number[], extra = 0) =>
      fillet(lot.map((p, i) => between(p, inner[i], offsets[i] + extra)), 4.86, 4);
    const setbacks = [
      [.37, .53, .35, .52, .31, .74, .46],
      [.74, .29, .59, .81, .52, .31, .32],
      [.31, .61, .93, .48, .85, .53, .78],
      [.92, 1.17, 2.91, 3.86, 2.14, .87, .59],
      [1.48, 1.86, 4.64, 5.11, 3.26, 1.71, 1.16],
      [1.07, 1.32, 4.47, 4.63, 3.08, 1.39, 1.68],
    ];
    // Continuous section, from the underside outwards and back to the
    // walking surface. Each change of depth also turns around the corners.
    function section(plan: Plan, level: number, start: [number, number], profile: [number, number, Material][]) {
      const ring = (distance: number, y: number) =>
        (distance ? expand(plan, distance) : plan).map(p => xyz(p, level + y));
      let tail = ring(...start);
      for (const [distance, y, m] of profile) {
        const head = ring(distance, y);
        const b = batch(m);
        for (let i = 0; i < plan.length; i++) {
          const j = (i + 1) % plan.length;
          b.quad(tail[i], head[i], head[j], tail[j]);
        }
        tail = head;
      }
    }
    const base = contour(lot.map(() => 1.24));
    g.extrude({ points: base }, -.631, .631, pavement);
    section(base, 0, [1.08, -.613], [
      [1.08, -.42, pavement], [.72, -.42, pavement], [.72, -.28, pavement], [.36, -.28, pavement],
      [.36, -.14, pavement], [0, -.14, pavement],
    ]);

    function ribbon(edge: Plan, y: number, roof: boolean) {
      g.extrude({ points: expand(edge, -.184) }, y - .786, .786, grc);
      section(edge, y, [-.184, -.786], [
        [0, -.741, grc], [0, -.697, grc], [-.065, -.685, steel],
        [-.065, -.603, lit], [.012, -.582, grc], [.035, -.267, grc],
        [-.012, -.235, grc], [-.012, -.199, steel], [.029, -.18, grc],
        [.007, .391, grc], [-.184, .391, grc], [-.184, 0, grc],
      ]);
      section(edge, y, [-.096, .391], [[-.096, 1.153, clear], [-.096, 1.207, steel]]);
      if (roof) section(edge, y, [-.713, 0], [[-.713, .296, grc], [-1.69, .296, foliage], [-1.69, 0, grc]]);
    }

    // Keep the planting along the outer edge of the wider L4 setback.
    // The clear gallery runs behind these troughs, away from the railing.
    function terrace(edge: Plan, level: number) {
      sides(edge, (a, b, i, span) => {
        if (i % 5 !== 4 || span < 19) return;
        const f = front(a, b), u = (i === 19 ? -.19 : .17) * span;
        const bed = fillet(rect(f, u, -.91, 8.38, .976), .44, 3);
        g.extrude({ points: bed }, level - .026, .539, grc);
        g.extrude({ points: expand(bed, -.093) }, level + .489, .401, foliage);
        for (let j = 0; j < 8; j++) {
          const a = i + 2.38 * j;
          const crown = new IcosahedronGeometry(1).rotateY(a).scale(.638, .34 + .098 * Math.cos(a), .384);
          g.add(crown, foliage, f(u + j - 3.5, level + .863 + .09 * Math.sin(a), -.91));
        }
      });
    }

    // The two street-level portals are inset into real gaps in the shop
    // glazing. A second inner screen closes the short entrance vestibule.
    function vestibule(f: Face) {
      const box = (x: number, y: number, d: number, w: number, h: number, t: number, m: Material) =>
        panel(g, f, [w, h, t], [x, y, d], m);
      box(0, 2.335, -2.68, 5.81, 4.67, .14, wood);
      box(0, 4.582, -1.064, 5.824, .189, 3.286, steel);
      box(0, 4.46, .431, 5.65, .058, .061, lit);
      box(0, 4.424, -1.76, 4.417, .133, .136, lit);
      for (const s of [-1, 1]) {
        box(s * 2.814, 2.249, -1.3, .174, 4.498, 2.62, wood);
        box(s * 2.812, 2.297, .077, .224, 4.594, .191, steel);
        box(s * 2.689, 2.291, .127, .028, 4.381, .033, lit);
        for (let j = 0; j < 6; j++) {
          box(s * (2.984 + .172 * j), 2.37, .111, .089, 4.741, .246, wood);
        }
        box(s * 1.381, 1.698, -.469, .079, 3.396, .134, steel);
        box(s * .125, 1.32, -.308, .034, 1.014, .034, steel);
        for (const y of [.879, 1.761]) box(s * .125, y, -.391, .035, .035, .169, steel);
      }
      for (const y of [.058, 3.352, 4.431]) box(0, y, -.47, 5.459, .114, .143, steel);
      for (const [x, right] of [[-2.726, -1.381], [-1.381, -.011], [.011, 1.381], [1.381, 2.726]]) {
        batch(clear).quad(f(x, .053, -.469), f(right, .053, -.469), f(right, 4.432, -.469), f(x, 4.432, -.469));
      }
    }

    for (let floor = 0; floor < 6; floor++) {
      const low = pitch[floor], high = pitch[floor + 1], head = high - .786;
      const edge = contour(setbacks[floor]);
      ribbon(edge, high, floor === 5);
      if (floor === 2) terrace(edge, high);
      const skin = floor === 0 ? contour([2.92, 2.46, 2.81, 3.47, 3.12, 3.31, 2.88]) :
        contour(setbacks[floor - 1], floor === 3 ? 3.96 : floor === 4 ? 2.86 : 2.34);
      sides(skin, (a, b, i, span) => {
        const f = front(a, b);
        const straight = i % 5 === 4, side = Math.floor(i / 5);
        const portal = floor === 0 && straight && (side === 5 || side === 3);
        const vent = straight && (side === 4 || side === 6) && floor > 0;
        const bay = (left: number, right: number, sill: number, top: number) => {
          const n = Math.max(1, Math.round((right - left) / 2.328));
          const offset = i * 23 + (left > 0 ? 11 : 0);
          // Keep horizontal UV units per pane, vertical units per floor.
          // A short rebate into each slab absorbs rounding at the joints.
          const below = sill - .008, above = top + .008;
          batch(vent ? louvre : windows).quad(f(left, above), f(left, below), f(right, below), f(right, above),
            offset, floor + 1, offset + n, floor);
          for (let j = 1; j < n; j++) {
            const x = left + (right - left) * j / n;
            const pier = j % 4 === 0 && !vent;
            const width = pier ? .364 : .067;
            batch(pier ? wood : steel).strut(f(x, below, .022), f(x, above, .022), width);
          }
        };
        if (portal) {
          bay(-span / 2, -2.82, low, head);
          bay(2.82, span / 2, low, head);
          bay(-2.82, 2.82, 4.662, head);
          vestibule(f);
        } else {
          bay(-span / 2, span / 2, low, head);
        }
        if (!straight && i % 2 === 0) {
          batch(steel).strut(xyz(a, low - .008), xyz(a, head + .008), .077);
        }
        if (straight && side === 0 && floor < 3) {
          for (let j = 0; j < 11; j++) {
            const u = span * (.44 - .032 * j);
            panel(g, f, [.106, head - low + .016, .314], [u, (head + low) / 2, .133], wood);
          }
        }
        if (!straight || span < 8) return;
        if (!portal) panel(g, f, [span, .141, .109], [0, low + .071, .032], steel);
        panel(g, f, [span, .084, .114], [0, head - .644, .031], steel);
        if (floor < 3 && span > 17) {
          const n = Math.floor(span / 7.5);
          for (let j = 0; j < n; j++) {
            const u = (j + .5 - n / 2) * span / n;
            if (portal && Math.abs(u) < 3.26) continue;
            g.add(new CylinderGeometry(.193, .214, head - low, 8, 1, true), grc, f(u, (head + low) / 2, 1.02));
          }
        }
      });
    }

    // The upper floors end at the shared survey pitch. The screened plant
    // enclosure accounts for the rest of the 40 m height. Its footprint,
    // grille courses and cooling equipment are estimates, not an MEP plan.
    const top = pitch[6];
    const plant = fillet(lot.map(([x, z]) => [x * .481, z * .443]), 2.566, 3);
    g.extrude({ points: plant }, top - .024, 5.61, louvre);
    g.extrude({ points: expand(plant, .177) }, top + 5.566, 40 - top - 5.566, grc);
    section(plant, top, [0, 5.493], [[.118, 5.493, steel], [.118, 5.557, lit], [.127, 5.566, steel]]);
    sides(plant, (a, b, i, w) => {
      if (i % 4 !== 3 || w < 6) return;
      const edge = front(a, b);
      const f: Face = (x, y, d) => edge(x, top + y, d);
      for (let j = 0; j < 8; j++) panel(g, f, [w - .086, .087, .141], [0, .52 + j * .621, .041], steel);
      for (const s of [-1, 1]) panel(g, f, [.18, 5.566, .251], [s * w * .372, 2.783, .044], grc);
    });
    const equipment = front(plant[15], plant[16]);
    for (const x of [-4.8, 0, 4.8]) {
      const [u, v] = planPoint(equipment, x, 2.142);
      g.extrude({ points: rect(equipment, x, 2.142, 3.79, 2.31) }, top - .033, 1.29, louvre);
      g.add(new CylinderGeometry(.915, .969, .201, 16), steel, [u, top + 1.341, v]);
      g.add(new CircleGeometry(.785, 16).rotateX(-Math.PI / 2), louvre, [u, top + 1.451, v]);
      for (let i = -3; i <= 3; i++) {
        panel(g, equipment, [2 * Math.sqrt(.815 ** 2 - (.2 * i) ** 2), .049, .044],
          [x, top + 1.463, 2.142 + i * .2], steel);
      }
    }
    batches.forEach(builder => builder.flush());
    return group();
  },
};
