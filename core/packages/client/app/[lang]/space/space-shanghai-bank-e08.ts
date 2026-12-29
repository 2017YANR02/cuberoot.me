import { IcosahedronGeometry } from 'three';
import { block, front, localFace, panel, planPoint, scaled, sides, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// KPF's interlocking bars and the university's level diagram (pp. 3–4).
// https://www.kpf.com/project/nyu-shanghai
// https://cdn.shanghai.nyu.edu/sites/default/files/nyush_qiantan_campus.pdf
// https://meet.nyu.edu/locations/campus-courtyard/
// https://icreem.shanghai.nyu.edu/en/event/2024-annual-conference
// The map's 28.8 m is nine generic storeys. The two-level screens, bridge,
// plant and terrace offsets are scaled visually from the built campus.
const campus = 1164785875, gardenRoom = 1546451605;
const levels = [.22, 5.85, 10.65, 15.1, 19.55, 24, 28.45, 32.65, 36.85, 41.35];
type Elevation = 'street' | 'garden' | 'lobby' | 'bronze' | 'fins' | 'joint';

export const bankE08: ShanghaiSite = {
  key: 'bankE08',
  ways: [campus, gardenRoom],
  build(lots, material) {
    const { g, outline, finish, group } = block('NYU Shanghai New Bund Campus', [-2105, 11418], lots, material);
    const plan = outline(campus);
    // Rectify to the north frontage. The south wing retains the diagonal
    // cut of the block and the west wing widens at the recital hall.
    const nw = plan[14], ne = plan[13];
    const angle = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]);
    const site = localFace(nw[0], nw[1], angle);
    const axis = localFace(...planPoint(site, 38.87, 52.64), angle);
    const footprint = (ring: Plan) => ring.map(([x, z]) => planPoint(axis, x, z));
    const rect = (x: number, r: number, z: number, s: number): Plan =>
      footprint([[x, z], [r, z], [r, s], [x, s]]);
    const white = exteriorFinish(finish('Ivory precast frames', 0xe9e8e3, .09, .53, .106), 'cladding');
    const beige = exteriorFinish(finish('Court granite', 0xbab8ae, .06, .74, .073), 'promenade');
    const bronze = exteriorFinish(finish('Bronze sunshades', 0x64544b, .46, .41, .062), 'bronze');
    const zinc = exteriorFinish(finish('Plant screens', 0x818b90, .36, .52, .051), 'louvre');
    const grass = bedding(finish('Living roofs and quadrangle', 0x809b44, .02, .92, .059));
    const leaf = bedding(finish('Courtyard trees', 0x406738, .018, .88, .06));
    const lamps = finish('Warm recessed strips', 0xffdfaf, .055, .42, .97);
    const academic = new Members(g, curtain(finish('Teaching bays', 0x384b5d, .36, .245), 'laminate'));
    const entry = new Members(g, curtain(finish('Reading hall glazing', 0x567181, .26, .213), 'entrance'));
    const piers = new Members(g, white), blades = new Members(g, bronze);
    const slab = (points: Plan, y: number, h: number, m = white) => g.extrude({ points }, y, h, m);
    const box = (x: number, y: number, z: number, w: number, h: number, d: number, m = white) =>
      panel(g, axis, [w, h, d], [x, y, z], m);

    // Double-height ivory reveals outside, much finer shaded mullions on
    // the quad. Unit-height glass UVs preserve individual lit classrooms.
    let paneOffset = 0;
    function elevations(ring: Plan, from: number, to: number, faces: Elevation[] | 'inward') {
      const bottom = levels[from], top = levels[to];
      const lo = bottom + .26, hi = top - .29;
      sides(ring, (a, b, i, span) => {
        const kind = faces === 'inward' ? 'garden' : faces[i];
        if (kind === 'joint') return;
        const f = faces === 'inward' ? front(b, a) : front(a, b), half = span / 2;
        const street = kind === 'street', screen = kind === 'bronze';
        const count = Math.max(1, Math.round(span / (street ? 3.24 : screen ? 7.4 : 4.58)));
        const divisions = kind === 'fins' ? count * 6 : count;
        const pitch = span / divisions;
        const panes = kind === 'lobby' || faces === 'inward' || !from ? entry : academic;
        const units = count * (screen ? 4 : 2);
        panes.quad(f(half, lo), f(half, hi), f(-half, hi), f(-half, lo),
          paneOffset, from, paneOffset + units, to);
        paneOffset += units + 7;
        const depth = street || kind === 'fins' ? .82 : screen ? .64 : kind === 'lobby' ? .16 : .38;
        const width = street ? (from >= 6 ? .57 : .84) : screen ? 1.14 : kind === 'lobby' ? .088 : .19;
        const batch = street || screen ? piers : blades;
        for (const [y, h] of [[bottom + .13, .26], [top - .145, .29]]) {
          panel(g, f, [span, h, depth + .13], [0, y, (depth + .13) / 2], white);
        }
        if (!screen && to - from === 2) {
          const y = levels[from + 1];
          blades.quad(f(half, y - .11, .078), f(half, y + .12, .078),
            f(-half, y + .12, .078), f(-half, y - .11, .078));
        }
        for (let j = 0; j <= divisions; j++) {
          const u = j * pitch - half;
          const l = Math.max(-half, u - width / 2), r = Math.min(half, u + width / 2);
          batch.quad(f(r, lo, depth), f(r, hi, depth), f(l, hi, depth), f(l, lo, depth));
          batch.quad(f(l, lo, depth), f(l, hi, depth), f(l, hi), f(l, lo));
          batch.quad(f(r, lo), f(r, hi), f(r, hi, depth), f(r, lo, depth));
          if (screen && j < count) {
            const end = u + pitch - width / 2;
            blades.quad(f(end, 4.43, .21), f(end, hi, .21), f(r, hi, .21), f(r, 4.43, .21));
            for (let k = 1; k < 10; k++) {
              const v = r + k * (end - r) / 10;
              blades.quad(f(v + .048, 4.43, .34), f(v + .048, hi, .34),
                f(v - .048, hi, .209), f(v - .048, 4.43, .209));
            }
          }
        }
      });
    }
    function bar(ring: Plan, from: number, to: number, faces: Elevation[], courtyard?: Plan) {
      const holes = courtyard && [courtyard];
      g.extrude({ points: ring, holes }, levels[from], .26, white);
      g.extrude({ points: ring, holes }, levels[to] - .29, .29, white);
      elevations(ring, from, to, faces);
      if (courtyard) elevations(courtyard, from, to, 'inward');
    }

    const inside = (x: number) => 37.75 - .248 * x;
    const outside = (x: number) => 66.27 - .264 * x;
    const south = (w: number, e: number) => footprint([
      [w, inside(w)], [e, inside(e)], [e, outside(e)], [w, outside(w)],
    ]);
    // block() places the local datum at −0.65. Footings enter the district
    // plane at −1 m, while the paved court sits at the Qiantan walk level.
    slab([plan[7], plan[0], nw, ne, plan[12], plan[11], plan[10], plan[9], plan[8]], -.38, .6, beige);
    // Four independent bases leave the gateways open. The broad opening
    // to the west carries a third-floor bridge below the reading hall.
    bar(rect(-38.7, 20.5, -52.5, -28.8), 0, 2, ['bronze', 'lobby', 'lobby', 'garden']);
    bar(footprint([[36.7, -52.5], [73.1, -52.5], [73.1, -37.9], [79.7, -37.9],
      [79.7, 5.6], [36.7, 13.4]]), 0, 2, ['bronze', 'garden', 'garden', 'bronze', 'lobby', 'lobby']);
    bar(south(-14.5, 79.45), 0, 2, ['lobby', 'street', 'bronze', 'lobby']);
    bar(footprint([[-57.5, -8.1], [-37.2, -8.1], [-37.2, 9.2], [-29.4, 9.2],
      [-29.4, 74], [-50.5, 79.42], [-57.5, 77.2]]), 0, 2,
      ['lobby', 'lobby', 'garden', 'lobby', 'street', 'street', 'bronze']);
    // The underside at the north gateway is two floors higher than the
    // colonnade. The glazed link is recessed beneath the library.
    bar(footprint([[-45.6, -51.4], [12, -51.4], [12, -36], [48, -36], [48, -48],
      [73, -48], [73, -28.4], [36.5, -28.4], [-45.6, -28.4]]), 2, 4,
      ['street', 'garden', 'lobby', 'garden', 'fins', 'garden', 'joint', 'lobby', 'garden']);
    bar(footprint([[36.5, -28.4], [78.2, -28.4], [78.2, inside(78.2)], [36.5, inside(36.5)]]),
      2, 4, ['garden', 'street', 'joint', 'lobby']);
    bar(south(-29.4, 78.2), 2, 4, ['garden', 'street', 'street', 'joint']);
    bar(footprint([[-56.3, -8.1], [-29.4, -8.1], [-29.4, 74], [-56.3, 79.3]]), 2, 4,
      ['garden', 'garden', 'street', 'street']);
    bar(rect(-44.5, -36.8, -28.4, -8.1), 2, 3, ['joint', 'lobby', 'joint', 'lobby']);
    for (const x of [-44.3, -37]) box(x, 10.61, -18.25, .14, .095, 20.3, lamps);

    // The long bars change direction and setback at each transfer floor.
    // Use a single annular slab per level to keep the four returns seamless.
    for (const [from, to, w, e, n, edge, left, right, head] of [
      [4, 6, -57.4, 80, -52.5, 0, -32.3, 35.7, -27.4],
      [6, 8, -54, 76.4, -47.7, 2.8, -35.8, 39, -30],
    ]) {
      const offset = from === 4 ? 2.65 : -5.7;
      const outer = footprint([[w, n + 9], [w + 11, n + 9], [w + 11, n], [12, n],
        [12, n + offset], [e - 7, n + offset], [e - 7, n + 11], [e, n + 11], [e, -8],
        [e - offset, -8], [e - offset, outside(e - offset) - edge], [w, outside(w) - edge]]);
      const quad = footprint([[left, head], [right, head], [right, inside(right) + edge], [left, inside(left) + edge]]);
      bar(outer, from, to, ['street', 'fins', 'street', 'fins', 'street', 'garden', 'fins',
        'street', 'fins', 'street', 'street', 'street'], quad);
    }
    bar(rect(-36, 42, -47, -33), 8, 9, ['street', 'garden', 'garden', 'garden']);
    bar(rect(43, 72, -37, 22), 8, 9, ['garden', 'street', 'street', 'lobby']);
    bar(rect(-50, -37, -28, 45), 8, 9, ['street', 'garden', 'garden', 'street']);

    // Bronze grille over the corner glazing, recessed portal lights and
    // continuous terrace rails at the projecting edges of the stone frames.
    for (let i = 0; i < 17; i++) {
      const h = 11.22 + i * .48;
      box(73.56, h, -38.3, .27, .087, 19.7, zinc);
    }
    for (const z of [-47.6, -42.8, -38, -33.1, -28.6]) box(73.55, 15.08, z, .17, 8.4, .097, zinc);
    box(28.6, 6.11, -44.5, 16.55, .31, 3.25, bronze);
    for (const x of [21.1, 36.1]) box(x, 3.09, -44.61, .28, 5.83, .28, bronze);
    for (const z of [-43.9, -45.7]) box(28.6, 5.93, z, 14.91, .085, .115, lamps);
    for (const [x, z, w, y] of [[54.7, -52.33, 35.4, 10.65], [-16.7, -51.85, 56.7, 28.45],
      [5.3, -48.09, 74.2, 36.85], [40.2, -53.49, 55.5, 36.85], [1.5, -27.68, 65.4, 28.45]]) {
      const count = Math.ceil(w / 2.72);
      box(x, y + 1.12, z, w + .1, .077, .08, bronze);
      for (let i = 0; i <= count; i++) {
        const u = x + w * (i / count - .5);
        blades.strut(axis(u, y, z), axis(u, y + 1.12, z), .073);
      }
    }

    // East hall colonnade, broad landing, and slender horizontal shades
    // on the opposite face of the quadrangle.
    for (let j = 0; j < 5; j++) box(30.5 + j * .53, .292 + j * .076, -10, 1.1, .15 + j * .152, 29.2, beige);
    box(34.85, .617, -10, 3.72, .8, 29.2, beige);
    box(33.6, 19.18, -10, 6.3, .74, 29.8);
    for (let j = 0; j <= 8; j++) {
      const z = -24.45 + j * 3.61;
      box(31, 9.9, z, 1.08, 17.85, .66);
      box(33.78, 18.52, z, 5.65, .68, .66);
    }
    for (let j = 0; j < 29; j++) box(-8, 2.11 + j * .57, -27.79, 45.2, .092, .36, zinc);
    for (let j = 0; j < 8; j++) box(-30.4 + j * 6.4, 9.84, -27.85, .105, 16.53, .21, zinc);
    for (const [x, z, turn] of [[36.6, -10, 1], [-37.2, 1, -1], [-1, -28.8, 0], [20, inside(20), 2]]) {
      const frame = localFace(...planPoint(axis, x, z), angle + (turn === 2 ? Math.PI - .243 : turn * Math.PI / 2));
      const floor = turn === 1 ? 1.015 : .22;
      panel(g, frame, [8.7, .28, 2.8], [0, floor + 3.9, 1.32], bronze);
      panel(g, frame, [7.96, .08, .12], [0, floor + 3.73, 2.55], lamps);
      for (let i = -3; i <= 3; i++) panel(g, frame, [.106, 3.85, .2], [i * 1.3, floor + 1.91, .19], bronze);
    }

    // The campus photos show a low planted roof beside the lawn.
    const room = outline(gardenRoom);
    const centre = planPoint(axis, 2.6, 8.7);
    bar(scaled(room, .927, centre), 0, 1, ['lobby', 'lobby', 'lobby', 'lobby']);
    slab(room, 5.85, .21);
    slab(scaled(room, .941, centre), 6.06, .22, grass);
    box(1.9, 6.36, 8.5, 1.86, .26, .82, zinc);
    box(0, .265, -10.5, 46.8, .095, 16.5, grass);
    for (let i = 0; i < 7; i++) box(-21 + i * 4.7, .318, -10.5, .29, .039, 16.53, beige);
    for (const [x, z, scale] of [[-21, -1.2, 1.67], [-18, -21, .78], [-4, -21, .87], [10, -21, .84],
      [23, -21, .83], [19, .6, .81], [25, 12, .96], [-19, 17.8, .84], [-11, 28, .92]]) {
      box(x, .46, z, 3.9 * scale, .52, 2.63 * scale, beige);
      box(x, .79, z, 3.78 * scale, .16, 2.51 * scale, grass);
      g.beam(axis(x, .7, z), axis(x + .44 * scale, 5 * scale, z), .32 * scale, bronze);
      for (let j = 0; j < 3; j++) {
        const t = x + j * 2.1;
        const tip = axis(x + 1.37 * scale * Math.cos(t), (5.6 + j * .73) * scale, z + 1.3 * scale * Math.sin(t));
        g.beam(axis(x + .32 * scale, 3.64 * scale, z), tip, .17 * scale, bronze);
        g.add(new IcosahedronGeometry(1.98 * scale, 0).scale(1.09, 1.21, .92), leaf, tip);
      }
    }
    // Roof plant and green strips are estimated inside the stepped parapets.
    for (const [x, z, w, d] of [[-24, 53, 18, 7.5], [24.1, 39.5, 12, 6], [48, 36, 17, 8],
      [68, 36, 16, 6], [76.7, 9, 6.7, 30], [-9, -31.41, 41, 1.51]]) {
      box(x, 36.94, z, w, .18, d, beige);
      box(x, 37.07, z, w - .34, .14, d - .34, grass);
    }
    for (const [x, z, w, d, y] of [[-41, 12, 6, 29, 41.35], [1, -40, 45, 7, 41.35],
      [59, -4, 15, 25, 41.35], [3, 47, 24, 7, 36.85]]) {
      box(x, y + 1.17, z, w, 2.36, d, zinc);
      box(x, y + 2.39, z, w + .26, .15, d + .26, beige);
      const n = Math.floor(Math.max(w, d) / 4);
      for (let i = 0; i < n; i++) {
        const u = (i + .5) / n - .5;
        box(x + (w > d ? u * w : 0), y + 2.67, z + (w < d ? u * d : 0), 2.44, .47, 2.32, bronze);
      }
    }
    for (const batch of [academic, entry, piers, blades]) batch.flush();
    return group();
  },
};
