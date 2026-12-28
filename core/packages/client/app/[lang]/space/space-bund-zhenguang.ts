import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, offsetPoint, planPoint, wall, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { brickwork } from './space-bund-zhenguang-brick';
import { streetFacades } from './space-bund-zhenguang-facades';
import { sides, sill, trueLightKit, type TrueLight } from './space-bund-zhenguang-kit';
import { shopfronts } from './space-bund-zhenguang-street';

// Both halves of the Hudec pair: the long elevation on Hong Kong Road
// is continuous. Heights from DCA's 25 m scale on the Yuanmingyuan Road
// elevation. Fit the horizontal rhythm to the existing OSM street widths.
export function zhenguangBund(lots: Lot, material: MaterialFactory, font: Font) {
  const site = trueLightKit(lots, material, font);
  const { g, plan, m, build } = site;
  const loop = [plan[plan.length - 1], ...plan, plan[0]];
  const inset = (distance: number, setback = 0): Plan => plan.map((_, i) => {
    const q = offsetPoint(loop, i + 1, distance);
    if (i === 6 || i === 7) q[0] -= setback;
    return q;
  });
  // Leave real space at street level behind the glazing. The solid core
  // begins behind the shop displays and the two recessed portals.
  g.extrude({ points: inset(.034) }, -.243, .225, m.jamb);
  // Cut only the east ground-floor corner, behind HU101 and the 209
  // vestibule. Retain the rear court, west wing, floor and soffit.
  const core = inset(2.173), shop = front(plan[8], plan[7]);
  const corner = (w: number, n: number) => planPoint(shop, w - site.south[1].span / 2, n);
  core.splice(7, 1, planPoint(site.east.face, 2.255, -2.173), corner(8.55, 11.115),
    corner(8.55, 6.79), corner(11.29, 6.79), corner(11.29, 2.173));
  // BASAO occupies the southwest corner up to the fourth Hong Kong
  // Road bay. Use the actual Huqiu return for the angled west edge.
  const tea = (x: number, n: number) => planPoint(site.south[0].face, x - site.south[0].span / 2, -n);
  core.splice(core.length - 1, 1, tea(18.198, 2.173), tea(18.198, 6.523),
    planPoint(site.west.face, site.west.span / 2 - 6.67, -2.173));
  g.extrude({ points: core }, -.032, 3.128, m.shade);
  g.extrude({ points: inset(.014) }, 3.093, .094, m.jamb);
  wall(g, inset(-.028), 3.147, 4.236, m.joints, inset(-.285));
  wall(g, inset(-.163), 3.682, 3.696, m.jamb, inset(-.166));
  g.extrude({ points: inset(-.313) }, 4.224, .053, m.jamb);
  g.extrude({ points: inset(-.329) }, 4.269, .061, m.stone);
  g.extrude({ points: inset(.397) }, 4.322, 15.077, m.plum);
  g.extrude({ points: inset(.411, .441) }, 19.377, 3.082, m.plum);
  g.extrude({ points: inset(.425, .932) }, 22.424, 3.238, m.plum);
  const brick = brickwork(site);
  streetFacades(site, brick);
  serviceCourt(site);
  roofscape(site, inset(.45, .968));
  shopfronts(site);
  return build();
}

function serviceCourt({ g, plan, m, rect, box, coping }: TrueLight) {
  const rim = plan.slice(0, 7);
  rim[0] = planPoint(front(plan[0], plan[1]), length(plan[0], plan[1]) / 2 - .296);
  rim[6] = planPoint(front(plan[5], plan[6]), -length(plan[5], plan[6]) / 2 + 1.287);
  coping(rim, .002, .715, 25.685, .238, m.stone);
  coping(rim, -.038, .816, 25.923, .079, m.jamb);
  // Exposed rendered party walls at either end. Steel casements and
  // service pipes face the narrow roof court between them.
  for (let i = 0; i < 6; i++) {
    const a = plan[i], b = plan[i + 1], f = front(a, b), w = length(a, b);
    const end = i === 0 || i === 5;
    const right = w / 2 - (i === 0 ? .25 : 0), left = -w / 2 + (i === 5 ? .261 : 0);
    if (end) {
      // The north return at Yuanmingyuan steps with the front. A single
      // uninterrupted pilaster here would stick out past both terraces.
      const returnWall = (b: number, t: number, retreat: number) => {
        const start = left + retreat;
        rect(f, start, right, b, t, -.059, m.rear);
        for (const x of [start + .17, right - .17]) box(f, x, (t + b) / 2, -.139, .34, t - b, .291, m.rear);
      };
      if (i === 5) {
        returnWall(.004, 19.333, 0);
        returnWall(19.333, 22.34, .426);
        returnWall(22.34, 25.847, .924);
      } else returnWall(.004, 25.847, 0);
      for (const y of [4.363, 10.282, 16.372, 22.374]) {
        const q = i === 5 && y > 19 ? 1.189 : .35;
        box(f, (i === 5 ? 1 : -1) * q / 2, y, -.045, w - q - .063, .081, .086, m.stone);
      }
    } else {
      rect(f, left, right, .004, 25.847, -.059, m.rear);
      const count = i === 1 || i === 4 ? 3 : 5, pitch = (w - .93) / count;
      for (let j = 0; j < count; j++) {
        const x = (j - (count - 1) / 2) * pitch;
        const width = (j === 0 && i === 3 ? .43 : .685) * pitch;
        for (let k = 2; k <= 8; k++) {
          const y = sill(k) + .089, h = 1.804, l = x - width / 2, r = x + width / 2;
          const pane = m.glass[(k * 5 + j * 3 + i) % 11 === 2 ? 2 : (k + j + i) % 2];
          rect(f, l - .109, r + .109, y - .08, y + h + .093, -.025, m.stone);
          rect(f, l - .046, r + .046, y - .02, y + h + .021, -.004, m.steel);
          rect(f, l, r, y, y + h, .014, pane);
          rect(f, x - .021, x + .021, y, y + h, .049, m.steel);
          rect(f, l, r, y + 1.198, y + 1.239, .052, m.steel);
          box(f, x, y - .058, .052, width + .185, .076, .251, m.jamb);
        }
      }
      // Offset the downpipe over the coursed belt and return to the
      // rendered wall at grade. Brackets sit either side of each bend.
      const x = right - .195;
      const path = [[25.79, -.329], [25.413, .061], [4.819, .061], [4.449, .416],
      [4.113, .416], [3.478, .134], [3.218, .097], [.416, .097], [.156, .315]];
      for (let j = 1; j < path.length; j++) {
        const [y, z] = path[j - 1], [t, d] = path[j];
        g.beam(f(x, y, z), f(x, t, d), .104, m.zinc, .104, true);
      }
      for (const y of [.546, 2.978, 4.883, 10.459, 16.513, 22.603, 25.116])
        box(f, x, y, .067, .181, .051, .199, m.metal);
      box(f, x, .021, .321, .348, .041, .337, m.steel);
      for (let i = 0; i < 6; i++) box(f, x - .125 + i * .05, .046, .32, .014, .019, .304, m.zinc);
      if (i === 2 || i === 3) {
        const x = (i === 2 ? -1 : 1) * w * .265;
        box(f, x, 1.355, -.014, 1.511, 2.717, .104, m.jamb);
        rect(f, x - .717, x + .717, .04, 2.676, .045, m.zinc);
        box(f, x, 1.352, .061, .014, 2.628, .018, m.steel);
        box(f, x, .024, .078, 1.572, .061, .365, m.stone);
        box(f, x, 2.821, .04, .583, .073, .197, m.steel);
        box(f, x, 2.781, .066, .514, .022, .109, m.display);
        for (const s of sides) box(f, x + s * .082, 1.143, .103, .039, .46, .052, m.brass);
        for (let j = 0; j < 6; j++) rect(f, x - .541, x + .541, 1.876 + j * .076, 1.909 + j * .076, .058, m.steel);
      }
    }
    const back = i === 5 ? 1.287 : i === 0 ? .296 : 0;
    const centre = (i === 5 ? 1 : -1) * back / 2;
    g.beam(f(centre - (w - back) / 2 + .133, 26.055, -.514), f(centre + (w - back) / 2 - .133, 26.055, -.514), .033, m.zinc);
  }
}

function roofscape({ g, plan, m, box, rect, west }: TrueLight, deck: Plan) {
  // District Housing Bureau overhead photograph: the waterproof deck,
  // red tiled terrace with paired skylights, clipped stair enclosure and
  // service bay occupy different parts of the joined roof.
  const f = front(plan[7], plan[9]);
  g.extrude({ points: deck }, 25.647, .061, m.roof);
  box(f, 10.946, 25.713, -5.974, 14.543, .054, 8.34, m.tile);
  for (const s of sides) {
    box(f, 10.944, 25.756, -5.976 + s * 4.177, 14.612, .103, .113, m.stone);
    box(f, 10.945 + s * 7.287, 25.762, -5.982, .115, .094, 8.317, m.stone);
  }
  for (const x of [5.45, 9.372]) {
    box(f, x, 25.879, -6.366, 1.477, .316, 1.665, m.jamb);
    box(f, x, 26.055, -6.366, 1.546, .087, 1.734, m.zinc);
    box(f, x, 26.108, -6.366, 1.408, .041, 1.577, m.glass[0]);
    box(f, x, 26.139, -6.366, .063, .046, 1.587, m.steel);
  }
  for (let i = 0; i < 4; i++) {
    const x = 8.087 + i * .844;
    box(f, x, 25.812, -2.773, .705, .164, .79, m.jamb);
    g.beam(f(x, 25.887, -2.773), f(x, 26.263, -2.773), .343, m.zinc, .343, true);
    g.beam(f(x, 26.251, -2.773), f(x, 26.354, -2.773), .481, m.steel, .481, true);
  }
  box(f, 1.996, 25.729, -6.435, .178, .053, 11.264, m.jamb);
  for (let j = 0; j < 2; j++) {
    const side = j ? 1 : -1, x = side * 14.672;
    box(f, x, 26.048, -15.372, 6.763, .698, 3.133, m.rear);
    box(f, x, 26.441, -15.372, 6.855, .127, 3.224, m.stone);
    box(f, x, 26.524, -15.369, 6.439, .081, 2.723, m.roof);
    for (let i = 0; i < 5; i++) box(f, x - 2.66 + 1.312 * i, 26.603, -15.371, .061, .102, 2.754, m.zinc);
  }
  // The refurbished west roof carries a dark louvred enclosure behind the
  // rose frontispiece. Set the old chamfered stair head inside that screen.
  const stair: Plan = [[-21.563, -12.915], [-16.34, -12.915], [-15.206, -11.692], [-15.206, -6.39],
  [-16.379, -5.247], [-21.586, -5.247]];
  g.extrude({ points: stair.map(([x, z]) => planPoint(f, x, z)) }, 25.682, 2.517, m.umber);
  const { face: w } = west;
  box(w, 0, 27.098, -5.577, 11.746, 2.834, 9.946, m.shade);
  box(w, 0, 28.547, -5.588, 11.982, .121, 10.132, m.zinc);
  for (const side of sides) {
    const across: Face = (x, y, z = 0) => w(side * x, y, -5.577 + side * (4.974 + z));
    const back: Face = (x, y, z = 0) => w(side * (5.873 + z), y, -5.577 - side * x);
    for (const [face, width] of [[across, 11.733], [back, 9.933]] as const) {
      for (let i = 0; i <= 6; i++) box(face, (i / 6 - .5) * (width - .054), 27.354, .042, .052, 2.284, .094, m.steel);
      for (let i = 0; i < 17; i++) {
        const y = 26.174 + i * .135;
        rect(face, -width / 2, width / 2, y, y + .086, .079, m.zinc);
        box(face, 0, y + .097, .06, width, .033, .121, m.steel);
      }
    }
  }
  // Panel seams, raised edging and service ladder at the back of the
  // enclosure. Leave the centre of the flat roof open as in the survey.
  for (let j = 0; j < 10; j++) box(w, -5.31 + j * 1.18, 28.618, -5.59, .034, .031, 10.061, m.steel);
  for (const s of sides) {
    box(w, s * 5.896, 28.637, -5.58, .09, .115, 10.068, m.zinc);
    box(w, 0, 28.636, -5.582 + s * 4.999, 11.846, .105, .099, m.zinc);
    box(w, s * .233, 27.172, -10.817, .041, 3.044, .054, m.zinc);
    for (const y of [25.835, 27.012, 28.375]) box(w, s * .232, y, -10.62, .056, .037, .402, m.zinc);
  }
  for (let i = 0; i < 10; i++) box(w, 0, 25.877 + i * .296, -10.803, .514, .035, .034, m.zinc);
  for (let i = 0; i < 6; i++) box(f, -10.026 + 2.065 * i, 25.717, -6.473, .02, .012, 11.728, m.jamb);
  for (let i = 0; i < 4; i++) box(f, -4.721, 25.724, -1.107 - i * 3.618, 12.827, .013, .024, m.jamb);
  for (const s of sides) {
    box(f, -5.816, 25.787, -6.217 + s * 5.219, 8.712, .178, .114, m.jamb);
    for (let j = 0; j < 7; j++) box(f, -9.734 + j * 1.304, 25.889, -6.22 + s * 5.218, .038, .175, .055, m.zinc);
    box(f, -5.821, 25.986, -6.226 + s * 5.218, 7.846, .035, .038, m.zinc);
  }
}
