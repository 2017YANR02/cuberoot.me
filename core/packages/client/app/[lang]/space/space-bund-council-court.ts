import * as THREE from 'three';
import { front, length, type Face } from './space-shanghai-block';
import labels from './space-shanghai-inscriptions.json';
import { range, sides, type Mat, type Council } from './space-bund-council-kit';

export function court(k: Council) {
  const {
    g, plan, west, wing,
    box, plane, reveal, storeys, print, pier, frond,
    stone, lintel, reveals, plinth, coursed, brick, ink, pewter, bronze, glass,
    opal, light, chalk, leaf,
  } = k;

  // The northwest return only clears the Lyceum tower at the back.
  // Keep its 12.78 m party wall blind. The opposite end opens on the
  // narrow lane by the Somekh Building and has single windows.
  const south = front(plan[1], plan[2]);
  const north = front(plan[3], plan[0]);
  const southW = length(plan[1], plan[2]);
  const backW = length(plan[2], plan[3]);
  const northW = length(plan[3], plan[0]);
  function ground(f: Face, w: number, z: number) {
    box(f, 0, .22, z - .214, w - .017, .8, .424, plinth);
    box(f, 0, 3.127, z - .239, w - .043, 5.105, .407, coursed);
    box(f, 0, 5.718, z - .192, w - .026, .509, .378, stone);
    box(f, 0, 5.59, z - .091, w - .061, .184, .32, lintel);
  }
  ground(south, southW, -.014);
  ground(north, northW, -.143);
  // The courtyard elevation faces a narrow stone-paved walk. The south
  // bays in Tian Fangfang's 05 view have milky roastery windows, paired
  // pull bars and three steps separated by planting, with no awnings.
  function courtGarden(x: number, width: number, index: number) {
    box(west, x, -.021, .318, width, .082, .815, ink);
    const count = Math.max(7, Math.round(width * 8.65));
    for (const i of range(count)) {
      const phase = x + i * 1.879 + index * .754;
      const u = x + (i / count - .5) * width;
      const z = .364 + .185 * Math.sin(phase * 4);
      const h = .268 + .169 * Math.sin(phase * .324) + .059 * Math.cos(phase);
      const plant = new THREE.IcosahedronGeometry(.173).scale(.921, .743, .975);
      g.add(plant, leaf, west(u, .112, z));
      g.beam(west(u, .054, z), west(u, h + .09, z), .014, leaf);
      // Vary the blade angles along the stem for views down the alley.
      for (const q of range(9)) {
        const a = phase + q * 2.39996;
        const reach = .16 + .119 * (.5 + .5 * Math.sin(a * 4.07));
        const base = .042 + (h + .026) * q / 9;
        const lift = .106 + .138 * Math.cos(phase + q * .219);
        frond(west, u, base, z, a, reach, lift, .056, q === 0 || (q === 5 && i % 3 > 0));
      }
    }
  }
  function courtyard() {
    const span = 4.326, w = 3.073;
    const boxes = (x: number, y: number, z: number, width: number, h: number, d: number, m: Mat) =>
      box(west, x, y, z, width, h, d, m);
    boxes(0, .223, -.223, backW - .046, .758, .391, plinth);
    boxes(0, 5.191, -.186, backW - .032, .329, .337, stone);
    boxes(0, 5.399, -.11, backW - .058, .136, .314, lintel);
    boxes(0, 5.549, -.149, backW - .036, .188, .362, reveals);
    boxes(0, 5.739, -.021, backW - .069, .229, .441, stone);
    boxes(0, 5.898, -.049, backW - .044, .121, .476, lintel);
    let start = -backW / 2;
    for (const i of range(11)) {
      const x = (i - 5) * span;
      const edge = x - w / 2;
      const u = (edge + start) / 2;
      pier(west, u, edge - start, -.038);
      start = x + w / 2;
      const cafe = i >= 8, door = cafe || i === 1 || i === 3 || i === 5 || i === 7;
      const pane = cafe ? chalk : i === 2 || i === 5 ? opal : glass[(i + 1) % 4];
      // The first 23 cm of the jamb are already the returned ends of
      // the chamfered blocks. Only the deeper return needs a lining.
      reveal(west, edge, start, .543, 5.083, -.268, -.322, plinth);
      // Preserve the closed service doors, opaque fanlights and café decals.
      // Only the lower glazing of the two occupied units is see-through.
      if (cafe || i === 3 || i === 4) {
        plane(west, edge, start, .574, 3.629, -.312, k.clear);
        boxes(x, 4.3675, -.312, w + .017, 1.477, .072, pane);
      } else boxes(x, 2.84, -.312, w + .017, 4.532, .072, pane);
      for (const j of range(5)) boxes(edge + .044 + j * (w - .088) / 4, 2.836, -.226, .063, 4.506, .121, ink);
      for (const y of [.65, 3.629, 5.031]) boxes(x, y, -.201, w, .077, .119, ink);
      if (door) {
        for (const t of sides) {
          const grip = x + t * .086;
          boxes(grip, 2.014, -.088, .036, 1.473, .066, ink);
          for (const y of [1.295, 2.732]) boxes(grip, y, -.154, .033, .042, .166, ink);
        }
        for (const j of range(3)) {
          const front = .863 - .307 * j;
          boxes(x, (j + .422) * .201, (front - .312) / 2, 2.186 - .017 * j, .229, front + .312, stone);
        }
      }
      if (cafe) print(west, labels.bundArabica + ' ARABICA', [x, 2.165, -.254], 2.237, .214, ink);
      const bed = door ? .989 : 2.324;
      courtGarden(u, bed, i);
      if (i % 2) {
        boxes(u, 4.761, .044, .134, .362, .196, ink);
        boxes(u, 4.577, .044, .107, .031, .167, light);
      } else if (i) {
        // Dogleg the rainwater heads around the projecting stone cornice.
        g.beam(west(u, .118, .121), west(u, 5.324, .121), .13, pewter, .13, true);
        g.beam(west(u, 5.25, .12), west(u, 5.991, .106), .142, pewter, .142, true);
        g.beam(west(u, 5.943, .106), west(u, 21.891, .106), .123, pewter, .123, true);
        for (const j of range(6)) boxes(u, 1.746 + j * 3.721, .082, .189, .059, .252, ink);
      }
    }
    pier(west, (start + backW / 2) / 2, backW / 2 - start, -.036);
    courtGarden((start + backW / 2) / 2, 1.347, 11);
  }
  courtyard();
  storeys(south, -southW / 2, southW / 2, -.027, [-6.095, -3.621, -.477, 2.665, 5.79], 'south', 26.418);
  storeys(north, -northW / 2, northW / 2, -.143, [6.578], 'north', 26.416);
  storeys(west, -backW / 2, backW / 2, -.034,
    range(11).flatMap(i => sides.map(s => (i - 5) * 4.326 + s * .882)), 'rear', 22.412);
  function sideLane(f: Face, w: number) {
    for (const i of range(3)) {
      const x = (i - 1) * w / 3;
      const exit = i === 1;
      const width = exit ? 2.053 : 2.579;
      box(f, x, 2.746, -.019, width + .216, 3.445, .202, plinth);
      box(f, x, 2.746, .028, width + .038, 3.29, .132, glass[(i + 1) % 3]);
      for (let j = -2; j <= 2; j++) box(f, x + j * width / 4, 2.746, .099, .051, 3.32, .083, ink);
      for (const y of [1.139, 3.631, 4.369]) box(f, x, y, .124, width + .097, .077, .078, ink);
      if (exit) {
        box(f, x, 1.631, .164, width + .114, 3.24, .106, ink);
        for (const s of sides) {
          box(f, x + s * width / 4, 1.645, .215, .964, 3.126, .057, pewter);
          box(f, x + s * .129, 1.589, .272, .039, .559, .073, bronze);
        }
        box(f, x, 3.44, .256, 2.552, .119, .573, pewter);
        box(f, x, 3.372, .272, 1.016, .026, .136, light);
      }
    }
  }
  sideLane(south, southW);
  for (const [f, w] of [[south, southW], [west, backW]] as const) {
    for (const t of sides) {
      const x = (w / 2 - .516) * t;
      g.beam(f(x, .44, .116), f(x, 21.626, .116), .146, pewter, .146, true);
      for (const j of range(6)) box(f, x, 1.164 + j * 3.856, .094, .274, .078, .297, ink);
    }
    box(f, 0, 17.787, .04, w, .17, .306, stone);
    box(f, 0, 21.943, .029, w, .354, .464, lintel);
  }
  for (const s of sides) {
    const x = s * (backW / 2 - wing / 2);
    plane(west, x - wing / 2, x + wing / 2, 22.412, 26.426, -.034, brick);
    box(west, x, 25.816, .035, wing, .182, .331, lintel);
    for (const dx of [-2.711, -.921, .921, 2.711]) {
      box(west, x + dx, 23.791, -.027, 1.188, 1.99, .096, glass[dx > 1 ? 3 : 0]);
      box(west, x + dx, 23.791, .034, .048, 1.992, .076, ink);
      box(west, x + dx, 24.325, .039, 1.189, .055, .074, ink);
      box(west, x + dx, 22.77, .029, 1.27, .093, .208, stone);
    }
  }
  box(south, 0, 25.73, -.04, southW - .043, .235, .431, stone);
  box(south, 0, 26.388, -.066, southW - .062, .118, .397, lintel);
  box(north, 0, 26.388, -.233, northW - .134, .119, .348, lintel);
}
