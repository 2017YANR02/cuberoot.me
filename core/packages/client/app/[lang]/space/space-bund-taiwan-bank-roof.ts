import * as THREE from 'three';
import { planPoint, type Face } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { bundFlag } from './space-bund-flag';
import { bankMark } from './space-bund-taiwan-bank-doors';
import { course, half, length, roofY, series, signs, type Bank } from './space-bund-taiwan-bank-kit';

const y = roofY;

// Each restored rooflight has four hipped panes and a light slot between
// the stainless curb and the dark glazing bead. The ridge is a segment.
function lantern(b: Bank, x: number) {
  const { box, g, m, south } = b;
  const n = -7.148;
  const bottom = y + .288;
  box(south, x, y + .088, n, 3.271, .135, 1.596, m.zinc);
  box(south, x, y + .184, n, 3.316, .076, 1.637, m.light);
  box(south, x, y + .259, n, 3.381, .089, 1.694, m.steel);
  const ridge = (a: number) => south(x + a, y + .845, n);
  const corner = (a: number, s: number) => south(x + a, bottom, n + s * .831);
  const vertices = [
    ridge(-.799), ridge(.799), corner(-1.674, 1), corner(1.674, 1), corner(-1.674, -1), corner(1.674, -1),
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices.flat(), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([.26, .5, .74, .5, 0, 0, 1, 0, 0, 1, 1, 1], 2));
  geo.setIndex([0, 2, 3, 3, 1, 0, 0, 1, 4, 1, 5, 4, 0, 4, 2, 1, 3, 5]);
  geo.computeVertexNormals();
  g.add(geo, m.opal);
  g.beam(ridge(-.825), ridge(.825), .078, m.steel);
  for (const s of signs) {
    g.beam(ridge(0), corner(0, s), .046, m.steel);
    for (const t of signs) {
      g.beam(ridge(.799 * t), corner(1.674 * t, s), .075, m.steel);
      g.beam(ridge(.799 * t), corner(.799 * t, s), .045, m.steel);
    }
  }
}

// The decking, green border and safety rail run parallel to Jiujiang
// Road. They turn to the oblique river front separately from the cornice.
function border(b: Bank) {
  const { g, m, box, south, east, cylinder, passages } = b;
  box(south, -21.71, y - .002, -7.148, 24.96, .046, 5.421, m.tile);
  for (const x of [-13.001, -18.644, -24.287, -29.93]) lantern(b, x);
  bankMark(b, (u, v, h = 0) => east(u - .419, y + .026 + h, -5.477 - v), 3.046, true);
  const p = [planPoint(east, half, -.492), ...passages];
  g.extrude(course(p, .008, -.343), y - .014, .7085, m.render);
  g.extrude(course(p, .05, -.358), y + .6945, .089, m.cut);
  g.extrude(course(p, -.329, -.447), y + .122, .05, m.light);

  const edge = (f: Face, start: number, end: number, d: number, h: number) => {
    const w = end - start, count = Math.ceil(w / 1.503);
    box(f, (start + end) / 2, y + h, d, w, .052, .072, m.steel);
    box(f, (start + end) / 2, y + h * .54, d, w, .026, .033, m.steel);
    for (let j = 0; j <= count; j++) {
      const u = start + j * w / count;
      box(f, u, y + h / 2, d, .039, h, .044, m.steel);
      box(f, u, y + .414, d + .099, .058, .049, .211, m.steel);
    }
  };
  edge(south, -length + 1.053, -1.011, -.716, 1.233);
  for (const s of signs) edge(east, 3.978 * s - 3.391, 3.978 * s + 3.391, -.921, 1.291);

  box(south, -20.724, y + .16, -1.202, 38.493, .33, .901, m.steel);
  box(south, -20.727, y + .181, -1.201, 38.415, .318, .832, m.turf);
  box(south, -20.719, y + .057, -1.664, 38.472, .059, .056, m.light);
  // The lower faces of the sedum are entirely inside the trough.
  const crown = new THREE.IcosahedronGeometry(1, 0);
  const tips = crown.getAttribute('position'), exposed: number[] = [];
  for (let i = 0; i < tips.count; i += 3)
    if (Math.max(tips.getY(i), tips.getY(i + 1), tips.getY(i + 2)) > 0) exposed.push(i, i + 1, i + 2);
  const foliage = crown.setIndex(exposed).toNonIndexed();
  for (const i of series(129)) {
    const u = -1.779 - i * .295, h = .097 + .044 * Math.sin(i * 13.21);
    const clump = foliage.clone().scale(.273, h, .283).rotateY(i * .872);
    g.add(clump, m.turf, south(u, y + .319, -1.205 + .164 * Math.sin(i * 1.631)));
  }
  for (const j of series(16)) {
    const x = -2.042 - j * 2.428;
    cylinder(south, x, y + .509, -1.294, .027, .565, m.steel, 7);
    cylinder(south, x, y + .803, -1.294, .045, .067, m.light, 8);
    cylinder(south, x, y + .863, -1.294, .129, .053, m.steel, 10);
  }
}

function steps(b: Bank) {
  const { box, g, m, south } = b;
  const x = -36.619;
  const h = 2.892;
  const start = -3.551, width = 1.136, count = 17, run = 4.432;
  box(south, -37.033, y + h - .102, -8.79, 2.147, .199, 1.657, m.steel);
  for (let i = 0; i < count; i++) {
    const z = start - i * run / count, top = y + (i + 1) * h / count;
    box(south, x, top - .028, z - .131, width, .068, .276, m.zinc);
    box(south, x, top - .043, z + .013, width - .093, .041, .029, m.light);
  }
  for (const sign of signs) {
    const u = x + sign * width / 2;
    g.beam(south(u, y + .016, start + .074), south(u, y + h - .092, start - run), .084, m.steel, .201);
    g.beam(south(u, y + h, -8.916), south(u, y - .023, -8.916), .105, m.steel);
    g.beam(south(u, y + 1.102, start), south(u, y + h + 1.102, start - run), .045, m.steel);
    for (const i of series(35))
      box(south, u, y + .49 + h * i / 34, start - run * i / 34, .022, 1.235, .024, m.steel);
    // At the landing leave the west side open onto the stair enclosure.
    if (sign === 1) {
      box(south, u, y + h + 1.102, -8.79, .046, .052, 1.645, m.steel);
      for (const i of series(12))
        box(south, u, y + h + .546, -8.095 - i * .136, .025, 1.106, .025, m.steel);
    }
  }
  box(south, -36.987, y + h + 1.102, -9.586, 1.906, .049, .045, m.steel);
  for (const i of series(14))
    box(south, -36.078 - i * .137, y + h + .552, -9.586, .023, 1.108, .026, m.steel);
}

function rooftopPlant(b: Bank) {
  const { g, m, box, cylinder, south } = b;
  const fan = (x: number, base: number, z: number, h: number) => {
    box(south, x, base + h / 2, z, 1.522, h, 1.69, m.zinc);
    for (const sign of signs) {
      const vent: Face = (u, v, d = 0) => south(x + sign * u, base + v, z + sign * d);
      box(south, x, base + .49 * h, z + sign * .848, 1.225, h * .728, .037, m.steel);
      for (const i of series(7))
        b.tooth(vent, 0, h * (.174 + i * .104), .879, 1.215, .038, .062, m.zinc);
    }
    cylinder(south, x, base + h, z, .553, .131, m.zinc);
    cylinder(south, x, base + h + .066, z, .486, .028, m.steel);
    cylinder(south, x, base + h + .096, z, .114, .052, m.zinc, 8);
    for (const i of series(5)) {
      const t = i * Math.PI / 5;
      const dx = .488 * Math.cos(t), dz = .488 * Math.sin(t);
      g.beam(south(x - dx, base + h + .103, z - dz), south(x + dx, base + h + .103, z + dz), .026, m.zinc);
    }
  };
  box(south, -41.694, y + 1.385, -9.155, 7.651, 2.786, 11.635, m.render);
  box(south, -41.694, y + 2.827, -9.155, 7.837, .136, 11.779, m.base);
  box(south, -41.704, y + 2.914, -9.155, 7.859, .057, 11.795, m.zinc);
  for (const n of [3.527, 14.791]) {
    box(south, -41.746, y + 3.992, -n, 7.592, .045, .052, m.steel);
    for (const i of series(31))
      box(south, -45.498 + i * .25, y + 3.439, -n, .025, 1.106, .029, m.steel);
  }
  for (const x of [-45.494, -37.998]) {
    for (const [a, c] of x < -40 ? [[3.52, 14.79]] : [[3.52, 7.955], [9.596, 14.79]]) {
      const count = Math.ceil((c - a) / .239);
      box(south, x, y + 3.992, -(a + c) / 2, .047, .045, c - a, m.steel);
      for (let i = 1; i < count; i++)
        box(south, x, y + 3.456, -a - (c - a) * i / count, .027, 1.099, .027, m.steel);
    }
  }
  for (const x of [-25.033, -26.916, -28.799, -30.682, -32.565, -34.448])
    fan(x, y + .021, -11.862, 1.294);
  for (const x of [-38.741, -40.361]) fan(x, y + .017, -2.392, 1.916);
  for (const x of [-39.74, -41.562]) fan(x, y + 2.946, -13.202, 1.243);
  for (const j of series(8)) {
    const x = -34.608 + 1.537 * j;
    box(south, x, y + .862, -10.427, 1.492, 1.738, .066, m.zinc);
    box(south, x - .764, y + .916, -10.427, .053, 1.832, .102, m.bronze);
  }
  box(south, -23.096, y + .858, -12.303, .078, 1.744, 3.842, m.zinc);
  for (const x of [-16.381, -12.269, -9.519]) {
    box(south, x, y + .126, -11.706, 1.769, .245, 1.41, m.zinc);
    box(south, x, y + .311, -11.706, 1.831, .128, 1.521, m.steel);
  }
  steps(b);
}

export function terrace(b: Bank) {
  const { m, g, east, south, box, finish } = b;
  const slab = new THREE.ExtrudeGeometry(shanghaiShape({ points: b.deck(-.307, -.433) }),
    { depth: .162, bevelEnabled: false }).rotateX(-Math.PI / 2);
  // Metric UVs align the boards with the street, not with the oblique Bund.
  const p = slab.getAttribute('position'), uv = slab.getAttribute('uv');
  const [x, z] = planPoint(south, 0), [a, c] = planPoint(south, 1);
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) - x, v = p.getZ(i) - z;
    uv.setXY(i, u * (a - x) + v * (c - z), u * (c - z) - v * (a - x));
  }
  g.add(slab, m.wood, [0, y - .162, 0]);
  border(b);
  rooftopPlant(b);
  box(east, 0, y + .329, -1.302, .919, .638, .835, m.render);
  box(east, 0, y + .663, -1.302, 1.038, .075, .913, m.cut);
  bundFlag(g, finish, east(0, y + .691, -1.302), 6.651, 2.919);
}
