import * as THREE from 'three';
import {
  between, block, counterclockwise, front, length, offsetPoint, onFace, panel, removeCollinearCaps, ribbon, sides, wall, wordmark,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Qiantan International Plaza, western retail podium only. Gensler's project
// description and BlackStation photographs show four retail levels stepping
// back to the east above Dongyu Road, towards the separate office tower.
// https://mydesignplus.cn/work_detail.asp?ID=3126
// https://www.prc-magazine.com/qiantan-international-plaza-shanghais-premier-new-business-address/
// The local Huangpu survey supplies the street notches and diagonal south
// frontage. Its 12 m height is a fallback. Storey heights, west setbacks and
// rooflight dimensions are estimates from the elevation and overhead view.
const way = 1332567433;
const floors = [.21, 6.21, 11.76, 17.31, 22.86];
// block() places its origin at -0.65 m. The street is at -1 m.
const street = -.35, footing = street - .03;

function inset(ring: Plan, depth: number) {
  const path = [ring[ring.length - 1], ...ring, ring[0]];
  return ring.map((_, i) => offsetPoint(path, i + 1, depth));
}

// Intersect the terrace edges with both oblique streets. Keep the original
// stepped alignment at the shared boundary with way/1332567432.
function setback(ring: Plan, west: number) {
  const result: Plan = [];
  sides(ring, (a, b) => {
    if (a[0] >= west) result.push(a);
    if ((a[0] < west) !== (b[0] < west)) result.push(between(a, b, (west - a[0]) / (b[0] - a[0])));
  });
  return result;
}

export const bankE06: ShanghaiSite = {
  key: 'bankE06',
  ways: [way],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Qiantan L+ Plaza west terraces', [-2026, 10603], lots, material);
    const use = civicFinishes(finish);
    const white = use('pearl-metal'), deck = use('pale-pavers'), frame = use('dark-metal');
    const shop = use('cafe-steel'), glass = use('glass-clear'), light = use('warm-linear');
    const bronze = use('aged-bronze'), lawn = use('park-grass'), leaf = use('low-shrub');
    const survey = outline(way);
    const yaw = Math.atan2(survey[2][0] - survey[3][0], survey[2][1] - survey[3][1]);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const footprint = survey.map(([x, z]): Point => [x * c - z * s, x * s + z * c]);
    g.extrude({ points: footprint }, footing, floors[0] - footing, deck);
    // A narrow movement joint keeps the east return off the adjacent shell.
    const ring = counterclockwise(footprint.map(([x, z], i): Point =>
      [x - (i === 2 || i === 3 ? .095 : 0), z + (i === 1 || i === 2 ? .11 : 0)]));
    const plates = [ring, ...[-33.4, -27.2, -20.3].map(west => setback(ring, west))];
    const atrium: Plan = [[2.4, -19.6], [13.55, 2.1], [-2.1, 2.1]];

    // Thin curtain-wall caps are three-sided folds. Their open backs meet
    // the glazing line. The deeper pale jambs pick out full tenant bays.
    function mullion(f: Face, x: number, y: number, top: number, wide: boolean, d = 0) {
      const r = wide ? .107 : .033, depth = d + (wide ? .36 : .123);
      const edge = (h: number) => [f(x - r, h, d), f(x - r, h, depth), f(x + r, h, depth), f(x + r, h, d)];
      ribbon(g, edge(top), edge(y), wide ? white : frame);
    }

    function frontage(f: Face, left: number, right: number, level: number, deep: boolean) {
      const base = floors[level], head = floors[level + 1] - .82;
      const span = right - left;
      const count = Math.max(1, Math.round(span / 1.73));
      const step = span / count;
      // The outer low-iron sheets on the street contain a recessed lit
      // display zone. Match the cafe-steel gallery UV cell to each bay and
      // storey so the night lighting falls between the actual mullions.
      const sheet = (a: number, b: number, d: number, skin: THREE.Material) =>
        ribbon(g, [f(a, head, d), f(b, head, d)], [f(a, base, d), f(b, base, d)], skin,
          (u, v) => [1.49 * (u + a - left) / step, 10.299 + (level + 1 - v) * 5.136]);
      if (deep) {
        // Leave a full pane before turning each oblique corner, keeping the
        // showcases behind neighbouring faces from cutting into each other.
        const depth = 1.32, a = left + step, b = right - step;
        sheet(left, a, 0, shop);
        sheet(b, right, 0, shop);
        sheet(a, b, -depth, shop);
        sheet(a, b, 0, glass);
        for (const x of [a, b]) panel(g, f, [.13, head - base, depth], [x, (base + head) / 2, -depth / 2], frame);
        for (let i = 1; i + 2 <= count - 1; i += 4) {
          const x = left + (i + 1) * step;
          panel(g, f, [step * 1.72, .29, .73], [x, base + .145, -.65], deck);
          panel(g, f, [step * 1.62, .08, .23], [x, head - .04, -.71], light);
          panel(g, f, [step * .62, .69, .46], [x - .32, base + .635, -.57], bronze);
        }
      } else sheet(left, right, 0, shop);
      for (let i = 1; i < count; i++) mullion(f, left + i * step, base, head, i % 5 === 0);
      if (span > 3) panel(g, f, [span - .05, .093, .087], [(left + right) / 2, head - .92, .041], frame);
    }

    function entrance(f: Face, y: number, head: number) {
      const half = 6.44, recess = 2.81, canopy = y + 3.68;
      for (const sign of [-1, 1]) {
        panel(g, f, [.41, head - y, recess + .23], [sign * (half - .205), (head + y) / 2, .115 - recess / 2], bronze);
        panel(g, f, [.068, canopy - y, .07], [sign * (half - .49), (canopy + y) / 2, -2.77], light);
      }
      ribbon(g, [f(-half, head, -recess), f(half, head, -recess)], [f(-half, y, -recess), f(half, y, -recess)], glass);
      for (let i = -3; i <= 3; i++) mullion(f, i * 1.51, y, canopy, false, -recess);
      for (const x of [-4.53, -1.51, 1.51, 4.53]) {
        for (const side of [-1, 1]) {
          const u = x + side * .17;
          panel(g, f, [.044, 1.13, .056], [u, y + 1.27, -recess + .158], bronze);
          for (const h of [.76, 1.78]) panel(g, f, [.044, .044, .14], [u, y + h, -recess + .07], bronze);
        }
      }
      panel(g, f, [12.1, .14, .16], [0, y + 3.07, -recess + .04], bronze);
      panel(g, f, [14.11, .34, 5.86], [0, canopy + .17, .11], white);
      panel(g, f, [13.97, .073, .19], [0, canopy - .033, 2.9], light);
      panel(g, f, [12.89, head - canopy - .34, .24], [0, (head + canopy + .34) / 2, 0], frame);
      wordmark(g, f, font, 'L+ PLAZA', [0, (head + canopy + .18) / 2, .119], 6.9, .625, light,
        { weight: 0, curveSegments: 2, depth: .057 });
      // A single extruded section joins the raised threshold to the sidewalk
      // without coincident faces between the four 140 mm risers.
      // Triangulate in whole centimetres so collinear stair noses stay
      // collinear before rotating the assembly into its diagonal street.
      const section = new THREE.Shape(), landing = Math.round(y * 100), sole = Math.round(footing * 100);
      section.moveTo(56, sole);
      section.lineTo(56, landing);
      for (let i = 0; i < 4; i++) {
        const d = 386 + i * 39;
        section.lineTo(d, landing - 14 * i);
        section.lineTo(d, i === 3 ? sole : landing - 14 * (i + 1));
      }
      section.closePath();
      const steps = new THREE.ExtrudeGeometry(section, { depth: 14.3, bevelEnabled: false });
      removeCollinearCaps(steps);
      onFace(g, f, steps.scale(.01, .01, 1).rotateY(-Math.PI / 2).translate(7.15, 0, 0), deck);

      // Continue the view through the doors to the opposite shopfront.
      const lobby: Face = (u, h, d = 0) => f(u, h, d - 12.7);
      frontage(lobby, -9.5, 9.5, 0, false);
      for (const sign of [-1, 1]) {
        panel(g, f, [.17, head - y, 10], [sign * 9.5, (head + y) / 2, -7.7], deck);
        panel(g, f, [.69, head - y, .69], [sign * 4.96, (head + y) / 2, -7.4], white);
        panel(g, f, [.081, head - y, .062], [sign * 4.96, (head + y) / 2, -7.04], light);
      }
      for (const d of [-4.7, -8.6, -11.3]) panel(g, f, [16.1, .082, .16], [0, head - .041, d], light);
    }

    function railing(path: Plan, base: number, closed = false) {
      wall(g, path, base + .089, base + 1.122, glass, path, closed);
      wall(g, path, base, base + .09, frame, path, closed);
      const line = closed ? [...path, path[0]] : path;
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1], b = line[i], w = length(a, b);
        const f = front(a, b);
        panel(g, f, [w, .083, .096], [0, base + 1.158, 0], bronze);
        const n = Math.ceil(w / 3.8);
        for (let j = 0; j < n; j++) {
          panel(g, f, [.057, 1.117, .071], [(j / n - .5) * w, base + .5585, 0], frame);
        }
      }
    }

    for (const [level, slab] of plates.entries()) {
      const y = floors[level], top = floors[level + 1], head = top - .82;
      const facade = inset(slab, level === 0 ? .56 : .43);
      const holes = level === 3 ? [atrium] : undefined;
      g.extrude({ points: slab, holes }, head, .82, white);
      // The cut line for the shop windows stops beneath the solid fascia.
      wall(g, inset(slab, .081), head - .108, head, frame);
      wall(g, inset(slab, .081), head - .16, head - .108, light);
      sides(facade, (a, b, _, span) => {
        const f = front(a, b), half = span / 2;
        const [x, z] = between(a, b, .5);
        if ((x > 48 && z < 18) || span < 4.7) {
          wall(g, [a, b], y, head, white, [a, b], false);
          return;
        }
        if (!level && z > 27 && span > 43) {
          frontage(f, -half, -6.44, level, true);
          entrance(f, y, head);
          frontage(f, 6.44, half, level, true);
        } else {
          frontage(f, -half, half, level, !level && x < -32 && span > 20);
        }
      });

      if (level === 3) {
        railing(inset(slab, .27), top, true);
      } else {
        // Stop the glass returns at the next tier rather than fencing off
        // the terrace from the shop behind it.
        const west = Math.min(...plates[level + 1].map(([x]) => x)) + .43;
        const rail = inset(slab, .43);
        const arc: Plan = [];
        sides(rail, (a, b) => {
          if (a[0] < west) arc.push(a);
          if ((a[0] < west) !== (b[0] < west)) arc.push(between(a, b, (west - a[0]) / (b[0] - a[0])));
        });
        railing(arc, top);
      }
    }

    function bed(x: number, z: number, w: number, d: number, y: number) {
      g.box([w, .46, d], [x, y + .23, z], deck);
      g.box([w - .17, .19, d - .17], [x, y + .55, z], lawn);
    }
    function tree(x: number, z: number, y: number, size: number) {
      const h = 1.98 * size;
      g.add(new THREE.CylinderGeometry(.074, .12, h, 6, 1, true), bronze, [x, y + .62 + h / 2, z]);
      for (let i = 0; i < 3; i++) {
        const a = .36 * x + 2.13 * i;
        const crown = new THREE.IcosahedronGeometry(size, 0).scale(.94, i === 0 ? 1.13 : .83, .88);
        g.add(crown.rotateY(a), i === 2 ? lawn : leaf,
          [x + .49 * Math.cos(a), y + .62 + h + (i === 0 ? .54 : -.09), z + .49 * Math.sin(a)]);
      }
    }

    // The three west-facing ledges follow Dongyu Road. Keep the narrower
    // ends open and provide a continuous path on the shop side of the beds.
    for (const [i, x] of [-36.52, -31.25, -25.15].entries()) {
      const y = floors[i + 1];
      for (const z of [-31.4, -10.1, 11.2, 29.5]) {
        const d = z > 20 ? 11.8 : 15.6;
        bed(x, z, 2.16, d, y);
        for (const sign of [-1, 1]) tree(x, z + sign * d * .263, y, .9 + .18 * Math.cos(z + x * sign));
        if (z < -20 || z > 20) {
          for (const end of [-1, 1]) g.box([.43, .41, .15], [x + 1.36, y + .205, z + end * 1.37], frame);
          for (let n = 0; n < 3; n++) g.box([.143, .081, 3.41], [x + 1.2 + .16 * n, y + .45, z], bronze);
        }
      }
    }

    // The triangular atrium is a real opening through the top slab. Its
    // triangular lights are supported on the curb and on transverse ribs.
    const roof = floors[4], top = roof + .68;
    g.extrude({ points: inset(atrium, -.33), holes: [atrium] }, roof, .68, frame);
    g.add(new THREE.ShapeGeometry(new THREE.Shape(atrium.map(([x, z]) => new THREE.Vector2(x, -z))))
      .rotateX(-Math.PI / 2), glass, [0, top, 0]);
    const rib = (a: Point, b: Point) => g.beam([a[0], top, a[1]], [b[0], top, b[1]], .14, white, .17);
    sides(atrium, rib);
    for (let i = 1; i < 9; i++) rib(between(atrium[0], atrium[1], i / 9), between(atrium[0], atrium[2], i / 9));
    for (let i = 1; i < 5; i++) rib(atrium[0], between(atrium[1], atrium[2], i / 5));

    bed(-6, -38.3, 22, 10.6, roof);
    bed(16, -36, 18.4, 15.2, roof);
    bed(-12.8, -11.4, 9.7, 20.6, roof);
    bed(21.2, -9.2, 7.7, 18.1, roof);
    bed(1.5, 17.6, 30.2, 15.1, roof);
    bed(32.4, 21.2, 12.4, 10.6, roof);
    for (const [x, z] of [[-15,-39], [-5,-39], [2,-36], [11,-39], [18,-35], [22,-32],
      [-15,-17], [-13,-9], [-11,-4], [21,-14], [22,-4], [-11,15], [-6,18], [9,22], [33,19]]) {
      tree(x, z, roof, 1.22 + .23 * Math.sin(x));
    }

    // Screened service court east of the rooflight, inside this lot.
    for (const x of [29.5, 46.7]) {
      g.box([.21, 2.12, 30.2], [x, roof + 1.06, -20.8], frame);
      for (let i = 0; i < 9; i++) g.box([.37, .082, 30.15], [x, roof + .22 + i * .219, -20.8], white);
    }
    for (const z of [-35.8, -5.8]) g.box([17.04, 2.12, .16], [38.1, roof + 1.06, z], frame);
    for (const x of [34.1, 41.8]) {
      for (const z of [-29, -18.9, -10.6]) {
        g.box([5.3, .35, 6.3], [x, roof + .175, z], deck);
        g.box([4.95, 1.44, 5.8], [x, roof + 1.07, z], white);
        for (const v of [-1.25, 1.25]) {
          g.add(new THREE.CylinderGeometry(1.12, 1.12, .16, 12), frame, [x, roof + 1.87, z + v]);
          for (let j = -2; j <= 2; j++) g.box([2 * Math.sqrt(1.25 - j * j * .14), .08, .066],
            [x, roof + 1.99, z + v + j * .374], bronze);
        }
      }
    }
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  },
};
