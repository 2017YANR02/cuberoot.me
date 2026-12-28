import * as THREE from 'three';
import { canopy } from './space-bund-peninsula-finish';
import { aisle, ceiling, pi, rim, sides, type Frame, type Hall } from './space-shanghai-bund-peninsula-hall-kit';

export const eastJamb = -11.129;

export function entry(h: Hall) {
  const { main, m, west, east } = h;
  const w = eastJamb - west, x = (west + eastJamb) / 2;
  main.tile(m.black, x, 0, -6.523, w, 7.654, .49);
  main.box(m.cream, west - .083, ceiling / 2, -6.598, .187, ceiling, 7.551);
  main.box(m.cream, eastJamb + .072, ceiling / 2, -7.488, .162, ceiling, 9.309);
  main.box(m.cream, (east + eastJamb) / 2, ceiling / 2, -10.274, east - eastJamb + .045, ceiling, .166);
  main.tile(m.cream, x, ceiling, -6.647, w, 7.418, 1.4, true);
  const f = main.at(canopy.x, 0, canopy.z);
  // Moving only the two centre leaves preserves both fixed entrance bays,
  // posts, transoms, the door mat and the lions in the original hotel.
  const jamb = 1.164;
  // Keep both side walls entirely behind the original 960 mm glazing recess.
  const lining = -.96 - .18;
  f.box(m.cream, x - canopy.x, (ceiling + 2.84) / 2, lining, w, ceiling - 2.84, .173);
  for (const s of sides) {
    const span = (s === 1 ? eastJamb - canopy.x : canopy.x - west) - jamb;
    f.box(m.cream, s * (jamb + span / 2), 1.418, lining, span, 2.856, .176);
    f.box(m.bronze, s * 1.398, 1.435, -.813, .483, 2.879, .573);
    f.box(m.bronze, s * 1.598, 3.149, -.824, .261, .658, .171);
    const leaf = f.at(s * 1.137, 0, -.799, -pi / 2 - s * .144);
    leaf.sheet(m.clear, .561, 1.411, 0, 1.064, 2.642);
    rim(leaf.at(.561, 1.422, 0), m.gold, 1.122, 2.811, .083, .092);
    leaf.box(m.bronze, .561, .18, 0, .998, .218, .074);
    for (const j of sides) {
      leaf.box(m.gold, .957, 1.211, j * .126, .038, .802, .038);
      leaf.box(m.gold, .957, 1.211 + j * .332, 0, .042, .047, .281);
    }
    const panel = f.at(s * 4.515, 0, lining - .122, pi);
    panel.sheet(m.ink, 0, 1.586, 0, 3.648, 3.146);
    rim(panel.at(0, 1.586, .04), m.gold, 3.743, 3.208, .082, .108);
    for (const j of sides) {
      panel.box(m.gold, j * .043, 1.552, .051, .041, 3.071, .062);
      panel.box(m.gold, j * .191, 1.273, .081, .039, .848, .056);
      for (let i = 0; i < 6; i++) {
        const from = .156 + i * .332;
        panel.bar(m.gold, [0, from, .047], [j * .968, from + .932, .047], .064);
        panel.bar(m.gold, [j * .968, from + .936, .047], [j * 1.803, from + 1.235, .047], .064);
      }
    }
    // Tall silk shades line up with the five lights of the existing lantern.
    for (const u of [3.758, 7.257]) {
      const p = f.at(s * u, 6.968, lining - .118, pi);
      p.sheet(m.curtain, 0, 0, 0, 2.296, 3.379);
      rim(p.at(0, 0, .044), m.mould, 2.402, 3.482, .069, .091);
      for (let i = -4; i <= 4; i++) p.box(m.gilt, i * .227, 0, .039, .025, 3.272, .03);
    }
    const lamp = f.at(s * 2.16, 1.92, lining - .251, pi);
    lamp.box(m.bronze, 0, 0, 0, .274, 1.45, .19);
    lamp.box(m.opal, 0, 0, .105, .223, 1.326, .146);
    h.lamps.push(lamp.point(0, 0, .251));
    for (const j of sides) lamp.box(m.gold, 0, j * .647, .122, .261, .065, .181);
  }
  f.box(m.bronze, 0, 3.283, -.844, 3.426, .438, .091);
  f.box(m.gold, 0, 2.832, -1.027, 2.371, .09, .476);
  // Close the soffit of the deep recess and carry the court's chevron
  // motif across the fixed green transom above the open pair.
  f.box(m.bronze, 0, 3.453, -.38, 3.414, .079, .783);
  f.box(m.gilt, 0, 3.012, -.616, 3.041, .032, .094);
  for (let i = -3; i <= 3; i++) {
    const span = f.at(i * .426, 3.061, -.624);
    for (const j of [0, 1]) for (const s of sides) {
      const y = j * .133;
      span.bar(m.gilt, [0, y, 0], [s * .185, y + .152, 0], .021);
    }
    span.box(m.gold, 0, .139, 0, .019, .324, .024);
  }
  // A shallow illuminated ceiling tray runs under the music balcony.
  for (const s of sides) {
    f.box(m.mould, 0, 4.267, -5.528 + s * 2.505, 15.497, .178, .107);
    f.box(m.gold, 0, 4.182, -5.528 + s * 2.506, 15.491, .029, .038);
    f.tile(m.opal, 0, 4.311, -5.528 + s * 2.379, 15.158, .123, Infinity, true);
    f.box(m.mould, s * 7.684, 4.269, -5.528, .119, .172, 5.015);
    for (let j = 1; j <= 3; j++) {
      const p = f.at(s * j * 2.096, 4.246, -7.435);
      p.disc(m.bronze, 0, .062, 0, .094, .127, .098, 8);
      p.disc(m.opal, 0, -.013, 0, .072, .039, .079, 8);
    }
  }
  // The name is read from the court. The patterned runner stops well
  // short of the central flower stand so there is room to turn both ways.
  f.tile(m.curtain, 0, .011, -3.192, 2.76, 4.674, .41);
  for (const s of sides) {
    f.tile(m.ink, 1.308 * s, .015, -3.192, .144, 4.663);
    f.tile(m.gold, 1.201 * s, .015, -3.192, .022, 4.68);
    for (let k = 0; k < 17; k++) {
      const t = f.at(s * 1.309, .019, -5.38 + k * .273, pi / 4);
      t.tile(m.cream, 0, 0, 0, .097, .097);
    }
    f.tile(m.gold, 0, .008, -6.581 + 2.066 * s, 16.486, .044);
    f.tile(m.mould, 0, .007, -6.58 + 2.155 * s, 16.481, .079);
    f.tile(m.gold, s * 8.224, .009, -6.581, .037, 4.13);
    for (const u of [3.89, 7.29]) {
      f.disc(m.gold, s * u, 4.342, -4.168, .178, .119, .216);
      f.disc(m.opal, s * u, 4.252, -4.168, .137, .079, .167);
      h.lamps.push(f.point(s * u, 4.142, -4.168));
    }
  }
  f.text(m.ink, 'THE PENINSULA', 0, .023, -2.797, 1.845, .201, true);
  f.tile(m.ink, 0, .023, -2.63, 1.897, .018);
  f.text(m.ink, 'SHANGHAI', 0, .024, -2.463, 1.096, .112, true);
  f.at(0, 0, lining - .132, pi).text(m.bronze, 'THE PENINSULA', 0, 7.21, 0, 2.59, .34);
}

function dial(h: Hall, f: Frame, angle: number) {
  const { m } = h;
  f.add(m.ink, new THREE.CircleGeometry(.51, 30, 0, pi));
  f.add(m.gold, new THREE.RingGeometry(.484, .538, 30, 1, 0, pi), 0, 0, .021);
  for (let j = 0; j < 15; j++) {
    const a = (.075 + .85 * j / 14) * pi;
    const c = Math.cos(a), s = Math.sin(a);
    f.bar(j % 3 ? m.gilt : m.opal, [.364 * c, .364 * s, .022], [.447 * c, .447 * s, .022], .017);
  }
  f.bar(m.flame, [0, 0, .046], [.396 * Math.cos(angle), .396 * Math.sin(angle), .046], .028);
  f.box(m.gold, 0, -.014, .047, 1.094, .048, .094);
  f.oval(m.gold, 0, .021, .078, .06, .06, .054);
}

export function lifts(h: Hall) {
  const { main, m, east } = h;
  const x = -4.96, w = x - east, mid = (x + east) / 2;
  main.tile(m.black, mid, 0, -16.106, w, 11.512, .52);
  main.tile(m.cream, mid, 4.26, -16.106, w, 11.53, 1.02, true);
  for (const s of sides) {
    main.box(m.cream, mid, 2.133, -16.106 + s * 5.795, w + .043, 4.319, .116);
    main.tile(m.gold, mid + s * (w / 2 - .393), .008, -16.093, .036, 10.92);
    main.box(m.opal, mid + s * 1.196, 4.21, -16.092, .094, .117, 9.537);
    for (const z of [-12.049, -15.562, -17.132, -20.623]) {
      main.box(m.gold, x - .017, 1.451, z + s * .059, .096, 2.91, .033);
    }
  }
  const end = main.at(mid, 2.171, -21.771);
  end.sheet(m.jade, 0, 0, 0, 3.162, 3.569);
  rim(end.at(0, 0, .064), m.gold, 3.233, 3.632, .062, .083);
  for (let j = 0; j < 7; j++) {
    const a = .209 + j * .164;
    end.add(m.gilt, new THREE.RingGeometry(a, a + .055, 24, 1, .18 * pi, 1.297 * pi), .04, .092, .036);
  }

  const portal = .826;
  const face = main.at(x, 0, aisle, pi / 2);
  // The front car is open at lobby level. The separate high-floor suite
  // is reached with the same floor selection used by other Shanghai sites.
  face.box(m.cream, 0, 3.432, -.088, portal * 2, 1.66, .179);
  for (const s of sides) {
    const span = (s === 1 ? 3.479 : 8.176) - portal;
    face.box(m.cream, s * (portal + span / 2), 2.125, -.102, span, 4.282, .203);
    face.box(m.ash, s * 1.058, 1.339, -1.137, .095, 2.694, 2.286);
    face.box(m.ink, s * .948, 1.295, -.16, .228, 2.606, .339);
    face.box(m.gold, s * .947, 1.013, -1.12, .052, .068, 2.04);
    face.box(m.gold, s * 1.21, 1.073, .042, .179, .492, .062);
    face.oval(m.opal, s * 1.21, 1.088, .083, .038, .038, .017);
  }
  face.tile(m.column, 0, .011, -1.111, 2.134, 2.272, .478);
  face.tile(m.opal, 0, 2.618, -1.111, 2.134, 2.273, Infinity, true);
  face.box(m.ash, 0, 1.333, -2.233, 2.119, 2.674, .124);
  face.sheet(m.jade, 0, 1.334, -2.16, 1.574, 2.216);
  rim(face.at(0, 1.335, -2.119), m.gold, 1.65, 2.31, .039, .027);
  face.box(m.gold, 0, 1.013, -2.05, 1.918, .068, .057);
  for (const z of [aisle, -18.87]) {
    const f = main.at(x, 0, z, pi / 2);
    rim(f.at(0, 1.331, .032), m.bronze, 2.007, 2.784, .162, .172);
    rim(f.at(0, 1.33, .141), m.gold, 1.876, 2.681, .037, .059);
    dial(h, f.at(0, 2.938, .039), z === aisle ? pi * .869 : pi * .307);
    if (z !== aisle) {
      for (const s of sides) {
        f.sheet(m.gilt, s * .411, 1.293, .018, .809, 2.572);
        for (let i = 0; i < 6; i++) {
          const y = .22 + .332 * i;
          f.bar(m.bronze, [s * .019, y, .057], [s * .808, y + .455, .057], .025);
        }
      }
    }
    main.disc(m.opal, mid, 4.173, z, .53, .175, .628, 20);
    h.lamps.push([mid, 4, z]);
  }
}
