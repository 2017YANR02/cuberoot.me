import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { arch, both, centre, crossing, each, ground, half, nave, north, south, threshold, type Studio } from './space-bund-union-craft';

export function concertHall(a: Studio) {
  const { g, m, box, mould, rod, lathe } = a;
  const floor = threshold;
  const room = localFace(centre, crossing, 0);
  box(ground, centre, floor / 2, (north + crossing + nave) / 2, 2 * half - .27, floor, crossing + nave - north - .146, m.tile);
  box(ground, centre, floor / 2, (south + crossing + nave) / 2, 2 * nave - .24, floor, south - crossing - nave - .105, m.tile);
  box(ground, centre, floor - .022, crossing + nave, 2 * nave - .28, .051, .227, m.brass);
  for (const s of both) {
    box(ground, centre + s * (nave + 2.5), 7.832, north + 2.5, 4.896, .137, 5.049, m.timber);
  }
  // The freestanding auditorium trusses sit just inside the masonry ribs.
  for (const i of each(4)) {
    const angle = i * Math.PI / 2;
    const f = localFace(centre - nave * Math.sin(angle), crossing + nave * Math.cos(angle), angle);
    const arc = { x: 0, r: 4.163, spring: 4.674, rise: 5.26, sill: .876 };
    mould(f, arc, 0, .524, -.233, .478, m.nave, true, 14);
    mould(f, arc, -.093, .081, -.287, .568, m.nave, true, 14);
    for (const s of both) {
      box(f, s * 4.414, 1.637, 0, .794, 1.204, .806, m.nave);
      box(f, s * 4.414, 2.279, 0, .89, .126, .864, m.stone);
      box(f, s * 4.414, 4.627, 0, .737, .126, .711, m.base);
    }
    const inner = arch(arc, -.204, 10), outer = arch(arc, .078, 10);
    for (const j of each(inner.length - 1)) {
      for (const path of [inner, outer]) rod(f, [...path[j], -.437], [...path[j + 1], -.437], .058, m.iron);
      rod(f, [...inner[j], -.437], [...outer[j + 1], -.437], .035, m.iron);
      if (j % 3 === 1) {
        const [x, y] = inner[j];
        lathe(f, x, -.437, y - .277, y, .092, m.iron);
        lathe(f, x, -.437, y - .297, y - .275, .077, m.lamp);
      }
    }
    // Retain daylight through the upper lancets. Blackout cloth flanks
    // the stage and absorbs reflections along both transept walls.
    const d = i === 2 ? 9.198 : 4.411;
    for (const s of both) {
      box(f, s * 2.638, 6.702, d, 1.57, 8.843, .118, m.velvet);
      for (const j of each(12)) box(f, s * (1.921 + .13 * j), 6.702, d - .064, .057, 8.836, .102, m.velvet);
      box(f, s * 2.638, 11.164, d, 1.649, .092, .14, m.iron);
    }
  }
  for (const z of [-11.4, -8.23, -5.18, 5.24, 8.17]) {
    for (const s of both) rod(room, [0, 15.431, z], [4.5 * s, 9.544, z], .229, m.timber);
    rod(room, [-4.573, 9.64, z], [4.573, 9.64, z], .122, m.iron);
  }
  // Perforated reflector with a radial brass frame and suspended lamps.
  for (const [radius, thick, y, mat] of [[2.368, .079, 7.122, m.brass], [2.273, .031, 7.044, m.lamp],
    [.271, .062, 7.103, m.brass]] as const) {
    g.add(new THREE.TorusGeometry(radius, thick, 6, 48).rotateX(Math.PI / 2), mat, room(0, y, 0));
  }
  for (const i of each(24)) {
    const q = i * Math.PI / 12, x = Math.cos(q) * 2.362, z = Math.sin(q) * 2.362;
    lathe(room, x, z, 7.157, 7.396, .043, m.lamp, .039, 8);
    if (i % 3 === 0) {
      rod(room, [x, 7.114, z], [0, 7.125, 0], .065, m.brass);
      rod(room, [x, 7.134, z], [0, 10.915, 0], .021, m.iron);
    }
  }
  lathe(room, 0, 0, 10.82, 15.737, .051, m.iron);
  function chair(x: number, z: number, angle: number) {
    const f = localFace(centre + x, crossing + z, angle);
    box(f, 0, floor + .44, 0, .455, .064, .434, m.linen);
    box(f, 0, floor + .792, -.219, .431, .169, .043, m.linen);
    box(f, 0, floor + .893, -.225, .48, .044, .055, m.wood);
    for (const s of both) {
      const u = s * .208;
      rod(f, [u, floor, -.238], [u, floor + .476, .202], .039, m.wood);
      rod(f, [u, floor, .212], [u, floor + .896, -.225], .042, m.wood);
      box(f, u, floor + .379, 0, .041, .067, .491, m.wood);
    }
  }
  for (const s of both) {
    for (const row of each(6)) for (const col of each(4)) {
      chair(s * (1.316 + .603 * col), -4.174 - row * .925 + .038 * col * col, -.074 * s * col);
    }
    for (const row of each(3)) for (const col of each(6)) {
      chair(s * (5.581 + row * .96), -1.575 + col * .629, Math.PI * .5 * s);
    }
  }
  const stage = localFace(centre, crossing + 3.671, 0);
  box(stage, 0, floor + .062, 0, 6.367, .124, 4.137, m.tile);
  box(stage, 0, floor + .12, -2.064, 6.394, .036, .055, m.brass);
  // A chamber grand on three brass casters. The tapered tail, separate
  // hinged lid, open fallboard, keys and prop read from the middle aisle.
  const y = floor + .124;
  const shape: [number, number][] = [[.128, -.591], [2.024, -.591], [2.232, -.419],
    [2.358, -.169], [2.307, .179], [2.056, .396], [1.649, .465], [1.183, .392], [.862, .527], [.726, .829], [.128, .829]];
  const points = shape.map(([x, z]): [number, number] => [centre + x, crossing + 3.671 + z]);
  g.extrude({ points }, y + .661, .293, m.piano);
  for (const [x, z] of [[.347, -.461], [.347, .678], [2.073, -.143]]) {
    lathe(stage, x, z, y, y + .082, .069, m.brass);
    lathe(stage, x, z, y + .077, y + .681, .052, m.piano, .089);
  }
  const lid = new THREE.Shape(shape.map(([x, z]) => new THREE.Vector2(x, -z)));
  g.add(new THREE.ExtrudeGeometry(lid, { depth: .044, bevelEnabled: false }).rotateX(-Math.PI / 2)
    .translate(0, 0, -.829).rotateX(.478).translate(0, 0, .829), m.piano, stage(0, y + .985, 0));
  rod(stage, [.456, y + .953, -.39], [.702, y + 1.587, -.358], .026, m.brass);
  box(stage, .018, y + .752, .119, .265, .103, 1.365, m.piano);
  for (const i of each(52)) {
    const z = -.529 + i * .0251;
    box(stage, .004, y + .811, z, .201, .029, .024, m.linen);
    if (![1, 4].includes(i % 7)) box(stage, .063, y + .839, z + .012, .157, .031, .014, m.piano);
  }
  box(stage, -.513, y + .514, .112, .446, .097, .678, m.piano);
  for (const s of both) for (const t of both) box(stage, -.513 + .168 * s, y + .243,
    .112 + t * .268, .052, .489, .052, m.piano);
}
