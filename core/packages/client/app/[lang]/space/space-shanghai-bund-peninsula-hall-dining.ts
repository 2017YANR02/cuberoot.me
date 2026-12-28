import * as THREE from 'three';
import { aisle, ceiling, pi, rim, sides, type Frame, type Hall } from './space-shanghai-bund-peninsula-hall-kit';

const orders = [-15.93, -22.88, -29.83];

// The three tall windows occupy the very same pitches as the openings
// in the north wall of way/177929846. Its face is not parallel to the road.
function northWall(h: Hall) {
  const { main, m, garden: f, pitch, cx } = h;
  const width = pitch * .635;
  const head = 7.15, sill = .193;
  const clear = width - .306;
  f.box(m.cream, 0, (ceiling + head) / 2, .993, 3 * pitch, ceiling - head, 1.1);
  for (const j of [-1, 0, 1]) {
    const x = j * pitch;
    f.box(m.column, x, sill / 2, 1, clear, sill, 1.123);
    rim(f.at(x, (head + sill) / 2, .544), m.bronze, clear + .047, head - sill + .052, .073, .163);
    for (const y of [2.151, 3.624]) f.box(m.bronze, x, y, .58, clear, .064, .092);
    f.box(m.gold, x, .215, 1.417, clear, .043, .354);
    f.box(m.mould, x, 7.414, 1.586, pitch - .047, .134, .191);
  }
  for (const side of sides) {
    for (const i of [0, 1]) {
      const span = (pitch - clear) / (i + 1);
      const x = side * (i ? 1.5 * pitch - span / 2 : .5 * pitch);
      f.box(m.column, x, head / 2, 1.006, span, head, 1.114);
      const drape = new THREE.PlaneGeometry(span + .257, 7.3, i ? 21 : 36, 6);
      const p = drape.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const u = p.getX(k), y = p.getY(k);
        p.setXYZ(k, u * (.984 - .013 * y), y, .076 * Math.cos(u * 31.5 + .062 * y) + .018 * Math.cos(y * 1.7 + u * 3));
      }
      drape.computeVertexNormals();
      f.add(m.curtain, drape, x, 3.663, 1.678);
      f.box(m.mould, x, 7.53, 1.722, span + .436, .224, .385);
    }
    f.box(m.cream, side * (1.5 * pitch - .082), ceiling / 2, 2.035, .184, ceiling, 3.34);
    const w = 10.12 - 1.5 * pitch;
    main.box(m.cream, cx + side * (10 - w / 2), ceiling / 2, -32.145, w, ceiling, .243);
    const blind = main.at(cx + side * 8.712, 0, -32);
    blind.sheet(m.ash, 0, 1.647, 0, 1.841, 3.294);
    rim(blind.at(0, 1.639, .048), m.bronze, 1.974, 3.372, .094, .14);
    for (const s of sides) {
      blind.sheet(m.jade, s * .434, 1.87, .032, .644, 2.253);
      blind.box(m.gold, s * .118, 1.184, .082, .049, .681, .059);
    }
    blind.sheet(m.black, 0, 4.108, .01, 1.924, 1.544);
    for (const s of sides) for (let i = 0; i < 4; i++)
      blind.bar(m.gold, [s * .853, 3.464 + i * .312, .022], [0, 3.786 + i * .312, .022], .029);
  }
  // The return is shallower on the west where the site jogs around the garden.
  main.tile(m.black, cx, 0, -33.591, 14.951, 2.882, .725);
  main.tile(m.cream, cx, ceiling, -33.548, 15.047, 2.816, 1.03, true);
}

// The lower quarter of the shaft is fluted. Modelling the
// reeds in section keeps the column readable even in silhouette.
function column(h: Hall, f: Frame) {
  const { m } = h;
  h.contact(f, .884, .66);
  const shaft = new THREE.CylinderGeometry(.696, .696, 2.216, 112, 1, true);
  const p = shaft.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = (i % 113) * pi / 2;
    const r = 1 + .048 * Math.sqrt(.5 + .5 * Math.cos(t));
    p.setXYZ(i, p.getX(i) * r, p.getY(i), p.getZ(i) * r);
  }
  shaft.computeVertexNormals();
  f.add(m.column, shaft, 0, 1.264, 0);
  f.disc(m.mould, 0, .091, 0, .754, .182, .744, 36);
  f.disc(m.mould, 0, 2.372, 0, .744, .074, .732, 36);
  f.disc(m.mould, 0, 5.831, 0, .711, 6.873, .693, 36, true);
  f.disc(m.gold, 0, 9.194, 0, .703, .162, .714, 36, true);
  f.disc(m.cream, 0, 9.34, 0, .736, .168, .883, 36);
}

function chandelier(h: Hall, f: Frame) {
  const { m } = h;
  h.lamps.push(f.point(0, 6.5, 0));
  f.disc(m.bronze, 0, 9.363, 0, .162, .118, .22);
  f.disc(m.gold, 0, 8.61, 0, .026, 1.451, .026, 8, true);
  // Cut vertical prisms, with the brass rims just proud of the glass.
  let y = 7.915;
  for (const [r, height, n] of [[.551, .803, 64], [.448, .581, 48], [.332, .508, 40]]) {
    const geo = new THREE.CylinderGeometry(r, r, height, n, 1, true);
    const p = geo.attributes.position;
    for (let j = 0; j < p.count; j++) if (j % (n + 1) % 2)
      p.setXYZ(j, p.getX(j) * .95, p.getY(j), p.getZ(j) * .95);
    const facets = geo.toNonIndexed();
    geo.dispose();
    facets.computeVertexNormals();
    f.add(m.opal, facets, 0, y - height / 2, 0);
    f.disc(m.gold, 0, y, 0, r + .012, .043, r + .012, 24);
    y -= height;
    f.disc(m.flame, 0, y, 0, r - .024, .042, r + .004, 24);
    f.disc(m.bronze, 0, y + .046, 0, r + .009, .021, r + .009, 24, true);
  }
  f.turn(m.opal, 0, y, 0, [[.047, -.204], [.18, -.161], [.263, -.094], [.307, -.014]], 20);
  f.disc(m.gold, 0, y - .21, 0, .037, .068, .078, 10);
}

// A pair of 6.5 m by 8 m reliefs, as documented by the hotel. Abstract
// folded sails and concentric waves vary in depth as well as colour. The
// individual relief facets are an interpretation, not a scan of the artwork.
function mural(h: Hall, f: Frame, side: number) {
  const { m } = h;
  const field = side < 0 ? m.jade : m.gilt;
  const fold = side < 0 ? m.gilt : m.jade;
  f.box(m.bronze, 0, 0, .037, 6.61, 8.113, .081);
  f.sheet(field, 0, 0, .083, 6.5, 8, 10, 12);
  rim(f.at(0, 0, .128), m.mould, 6.785, 8.302, .092, .193);
  rim(f.at(0, 0, .154), m.gold, 6.538, 8.048, .034, .037);

  // Curl each petal between a pair of endpoints. The ingoing and outgoing
  // edges approach the same point without a zero-width terminal triangle.
  function sweep(a: number, b: number, c: number, d: number, bulge: number, width: number, relief: number, mat = field) {
    const path = new THREE.PlaneGeometry(1, 1, 13, 4);
    const p = path.attributes.position;
    const du = c - a, dv = d - b, l = Math.hypot(du, dv);
    for (let i = 0; i < p.count; i++) {
      const t = p.getX(i) + .5, v = p.getY(i) * 2;
      const rise = .018 + Math.sin(t * pi);
      const extent = rise * (bulge + width * v);
      p.setXYZ(i, side * (a + du * t - dv / l * extent),
        b + dv * t + du / l * extent, .091 + relief * (1 - v * v) * rise);
    }
    if (side < 0) {
      const a = path.index!.array;
      for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]];
    }
    path.computeVertexNormals();
    f.add(mat, path);
  }
  sweep(-2.98, -2.949, .14, .47, .387, 1.008, .214);
  sweep(-2.97, -2.946, 2.706, -1.314, -.493, .746, .174, fold);
  sweep(.14, .47, 2.704, -1.31, .546, .871, .268);
  sweep(.14, .47, -.54, 2.376, .425, .655, .217, fold);
  sweep(-2.91, .384, -.539, 2.373, -.636, .612, .22);
  sweep(-2.909, .386, -2.373, 3.756, .204, .502, .186);
  sweep(-2.373, 3.757, 1.321, 3.229, -.589, .647, .205, fold);
  sweep(1.319, 3.222, 2.687, .382, .74, .532, .227);
  sweep(-2.95, -2.941, -2.916, .374, -.672, .548, .183, fold);
  for (let i = 0; i < 6; i++) {
    sweep(-.733, -.617, 2.27, -1.283, .061 - i * .094, .046, .231 + i * .014, i % 2 ? m.gold : m.gilt);
    const x = side * (.28 + .178 * i), y = 2.143 - .104 * i;
    f.box(m.gold, x - side * .412, y, .319, .794, .056, .04);
    f.oval(m.gold, x, y, .324, .066, .066, .059);
  }
  for (let i = 0; i < 9; i++) {
    const x = side * (.298 + .634 * (i % 4) + .182 * Math.floor(i / 4));
    const y = -3.444 + .254 * (i % 4) + .414 * Math.floor(i / 4);
    f.oval(i % 2 ? m.gilt : m.gold, x, y, .136, .182, .182, .112, 1);
  }
}

function coffers(h: Hall) {
  const { main, m, cx } = h;
  const f = main.at(cx, ceiling, -21.681);
  f.tile(m.cream, 0, 0, 0, 20.02, 20.96, 1.25, true);
  for (const s of sides) {
    // Deep crown and cove, and a narrow light wash over each relief.
    for (const [x, y, w, d] of [[9.8, -.272, .425, .201], [9.717, -.117, .61, .188],
      [9.574, -.301, .065, .108], [4.291, -.046, .086, .105]]) {
      f.box(m.mould, s * x, y, 0, w, d, 20.914);
    }
    f.box(m.gold, s * 9.611, -.236, 0, .058, .072, 20.93);
    for (let i = 0; i < 12; i++) {
      const z = 1.649 * (i - 5.5);
      f.disc(m.bronze, s * 8.131, -.014, z, .111, .039, .108, 8);
      f.disc(m.flame, s * 8.131, -.037, z, .073, .018, .081, 8);
    }
    f.box(m.mould, s * 3.942, -.096, 0, .183, .205, 18.265);
    f.box(m.mould, 0, -.101, s * 9.123, 8.047, .185, .154);
  }
  // A six-light-wide backlit art-glass grid. Fine raised fan strokes
  // interrupt the glow but do not create a separate batch per coffer.
  const w = 1.259, d = 1.496;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) {
    const u = w * (i - 2.5), v = d * (j - 5.5);
    f.tile(m.honey, u, -.047, v, w - .105, d - .111, Infinity, true);
    for (let k = 0; k < 2; k++) {
      const r = .253 + k * .143;
      const arc = new THREE.RingGeometry(r - .021, r, 8, 1, .151, pi - .302);
      f.add(m.opal, arc.rotateX(pi / 2).rotateY((i + j) % 2 ? pi : 0), u, -.063, v + ((i + j) % 2 ? .163 : -.163));
    }
  }
  for (let i = -3; i <= 3; i++) f.box(m.mould, w * i, -.093, 0, .131, .184, d * 12);
  for (let i = -6; i <= 6; i++) f.box(m.mould, 0, -.097, d * i, 7.548, .194, .14);
}

export function diningRoom(h: Hall) {
  const { main, m, cx } = h;
  main.tile(m.black, cx, 0, -21.25, 20, 21.8, .62);
  main.tile(m.cream, cx, ceiling, -10.7755, 20, .851, .52, true);
  for (const s of sides) {
    const wall = main.at(cx + s * 10, 0, 0, s * pi / 2);
    // The west opening reaches reception, the east opening reaches the
    // guest lifts. Neither opening has a backing plane beneath its lintel.
    const span = 4.68, north = aisle - span / 2;
    const start = -32.18;
    wall.box(m.cream, (north + start) / 2 * s, ceiling / 2, -.098, north - start, ceiling, .198);
    wall.box(m.black, (north + start) / 2 * s, .109, .015, north - start, .217, .049);
    wall.box(m.cream, aisle * s, (ceiling + 3.83) / 2, -.098, span, ceiling - 3.83, .198);
    wall.box(m.cream, s * -10.872, 1.891, -.098, 1.098, 3.828, .198);
    if (s === 1) wall.box(m.cream, s * -10.872, 6.612, -.098, 1.098, 5.635, .198);
    for (const j of sides) wall.box(m.column, aisle * s + j * 2.342, 1.956, .026, .156, 3.935, .112);
    wall.box(m.mould, aisle * s, 3.941, .036, 4.84, .211, .155);
    mural(h, wall.at(-23.97 * s, 4.642, 0), s);
    for (const z of orders) {
      column(h, main.at(cx + s * 5.972, 0, z));
      chandelier(h, main.at(cx + s * 4.84, 0, z + .472));
    }
  }
  northWall(h);
  coffers(h);
}
