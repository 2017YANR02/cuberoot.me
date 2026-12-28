import { localFace, planPoint, type Face } from './space-shanghai-block';
import { either, offset, type Hotel } from './space-bund-peninsula-kit';
import type { Facades } from './space-bund-peninsula-front';
import { canopy } from './space-bund-peninsula-finish';

const { x: entranceX, z: entranceZ, half, projection } = canopy;

// Five tall lights above a three-door vestibule. The canopy is carried
// by two pairs of square bronze posts and rods from the outer two piers.
export function porteCochere(site: Hotel, facades: Facades) {
  const { g, m, box, rect, inscription, drum } = site;
  const { lightwell, doors, coping } = facades;
  const f = localFace(entranceX, entranceZ, 0);
  let edge = -9.838;
  const lights = [[-7.257, 1.767], [-3.758, 2.546], [0, 2.546], [3.758, 2.546], [7.257, 1.767]];
  for (const [x, w] of lights) {
    const gap = x - w / 2 - edge;
    rect(f, edge + gap / 2, 4.426, 13.64, gap, 0, m.stone);
    rect(f, x, 4.426, 4.873, w, 0, m.base);
    lightwell(f, x, 4.873, 11.51, w, m.shop, 0, .436, .093, 2.102);
    rect(f, x, 9.018, 9.119, w - .09, -.339, m.metal);
    rect(f, x, 11.51, 13.64, w, 0, m.stone);
    edge = x + w / 2;
  }
  rect(f, (edge + 9.838) / 2, 4.426, 13.64, 9.838 - edge, 0, m.stone);
  coping(f, 19.839, 13.64, true);
  for (let i = 0; i < 99; i++) rect(f, (i - 49) * .198, 12.91, 13.303, .047, .201, m.reveals);
  for (const s of either) {
    for (let j = -1; j <= 1; j++) {
      rect(f, s * 1.882 + j * .19, 11.55, 12.819, .048, .023, m.reveals);
      rect(f, s * 5.719 + j * .19, 11.55, 12.819, .048, .023, m.reveals);
    }
    rect(f, s * 8.159, -.38, 4.426, 3.358, 0, m.stone);
    rect(f, s * 2.135, .177, 4.426, .832, 0, m.trim);
    doors(offset(f, s * 4.515), 3.928, .177, 3.427, .96);
    rect(f, s * 4.515, 3.604, 4.426, 3.928, 0, m.metal);
    for (const j of either) box(f, s * 4.515 + j * 1.788, 2.019, -.125, .141, 3.779, .541, m.brass);
  }
  rect(f, 0, 3.614, 4.426, 3.438, 0, m.metal);
  rect(f, 0, -.38, .177, 12.96, 0, m.base);
  // The central leaves swing into the vestibule in bundPeninsulaHall.
  for (const x of [-4.515, 0, 4.515]) {
    const w = x === 0 ? 3.438 : 3.928;
    const recess = x === 0 ? .756 : .96;
    box(f, x, 3.467, .019 - recess, w - .338, .632, .148, m.awning);
    box(f, x, 3.102, .04 - recess, w - .157, .152, .205, m.brass);
    for (const s of either) {
      box(f, x + s * (w / 2 - .551), 1.642, .108 - recess, .123, 2.841, .093, m.brass);
      if (x !== 0) box(f, x + s * .113, 1.642, .226 - recess, .127, 2.841, .092, m.brass);
    }
  }
  for (const s of either) {
    box(f, s * 1.643, 1.889, -.306, .147, 3.436, .689, m.metal);
    box(f, s * 2.146, 2.058, .027, .75, 3.922, .279, m.trim);
    for (const z of [3.051, 12.228]) {
      const x = s * 8.191;
      box(f, x, 2.227, z, .356, 4.586, .47, m.brass);
      box(f, x, .437, z, .711, .889, .787, m.base);
      box(f, x, .898, z, .754, .105, .854, m.brass);
      box(f, x, 4.208, z, .559, .368, .64, m.metal);
      for (const j of either) rect(offset(f, x, z), j * .096, .956, 4.041, .035, .239, m.metal);
    }
    const a = f(s * 5.758, 8.489, .121);
    const b = f(s * 8.284, 5.702, 9.514);
    g.beam(a, b, .049, m.dark, .049, true);
    box(f, s * 5.758, 8.489, .079, .284, .464, .32, m.brass);
    box(f, s * 8.284, 5.563, 9.514, .431, .333, .482, m.metal);
    guardian(site, f, s);
  }
  // Three pitched roof lights continue through the underside of the canopy
  // and cast a warm glow over the doors. Leave the openings clear of fascia.
  const skylights = [-4.449, 0, 4.449];
  const slab = (x: number, r: number, a: number, b: number) =>
    [planPoint(f, x - r, a), planPoint(f, x + r, a), planPoint(f, x + r, b), planPoint(f, x - r, b)];
  // The slab contour is clockwise in Shape's XY plane. Opposite winding
  // gives the reveals inside each aperture inward-facing normals.
  const holes = skylights.map(x => slab(x, 1.567, .436, 3.897).reverse());
  g.extrude({ points: slab(0, half - .0495, -.054, projection - .01), holes }, 4.39, 1.133, m.metal);
  box(f, 0, 5.286, projection - .028, 2 * half + .123, .16, .211, m.brass);
  for (const s of either) box(f, s * (half - .042), 5.286, projection / 2 - .082,
    .207, .16, projection - .117, m.brass);
  for (const x of skylights) {
    for (const s of either) {
      const a = x + Math.min(0, s * 1.623), b = x + Math.max(0, s * 1.623);
      const y0 = s > 0 ? 6.073 : 5.522, y1 = s > 0 ? 5.522 : 6.073;
      site.quad(m.glass[0], f(a, y0, .391), f(a, y0, 3.953), f(b, y1, 3.953), f(b, y1, .391));
      site.quad(m.opal, f(a, y0 - .017, .391), f(b, y1 - .017, .391),
        f(b, y1 - .017, 3.953), f(a, y0 - .017, 3.953));
      for (let i = 0; i < 6; i++)
        g.beam(f(a, y0, .41 + .707 * i), f(b, y1, .41 + .707 * i), .075, m.metal);
      const z = s > 0 ? 3.953 : .391;
      site.quad(m.metal, f(x - s * 1.621, 5.522, z), f(x + s * 1.621, 5.522, z),
        f(x + s * .019, 6.073, z), f(x - s * .019, 6.073, z));
      const inside = z - s * .038;
      site.quad(m.brass, f(x + s * 1.621, 5.522, inside), f(x - s * 1.621, 5.522, inside),
        f(x - s * .019, 6.073, inside), f(x + s * .019, 6.073, inside));
      box(f, x + 1.593 * s, 4.372, 2.155, .112, .123, 3.692, m.brass);
    }
    box(f, x, 6.059, 2.172, .11, .122, 3.689, m.metal);
  }
  // Illuminated glass flutes run to both returns. Each flute tapers down
  // to a chevron, with a dark bead on the back and a fine brass edge.
  for (const sign of either) {
    const end = sign * 4.047;
    canopyLights(site, offset(f, (end + sign * half) / 2, projection), half - Math.abs(end), 10);
    const [x, z] = planPoint(f, sign * half, projection / 2);
    canopyLights(site, localFace(x, z, -sign * Math.PI / 2), projection, 25);
  }
  box(f, 0, 4.786, projection, 8.105, .981, .173, m.metal);
  for (const s of either) box(f, 0, 4.786 + s * .459, projection + .089, 8.123, .044, .045, m.brass);
  inscription(f, 'THE PENINSULA', 4.806, 6.868, .49, projection + .109, m.opal, .054);
  for (let j = 0; j < 5; j++) {
    const x = 3.546 * (j - 2);
    box(f, x, 4.339, projection / 2, .088, .154, projection, m.brass);
    for (let i = 0; i < 6; i++) {
      if (i < 2 && j > 0 && j < 4) continue;
      const [px, pz] = planPoint(f, x + .496, 1.06 + 2.125 * i);
      drum(px, pz, 4.306, 4.429, .117, m.metal, .119, 8, true);
      drum(px, pz, 4.271, 4.311, .085, m.opal, .092, 8, true);
    }
  }
  for (let j = 1; j <= 5; j++) box(f, 0, 4.359, 2.125 * j, 2 * half - .143, .107, .089, m.metal);
  box(f, 0, .053, 1.64, 20.363, .246, 5.932, m.paving);
  box(f, 0, .012, 4.814, 20.61, .167, .489, m.reveals);
  box(f, 0, .143, 4.615, 20.438, .066, .102, m.trim);
  for (const x of [-4.515, 0, 4.515]) {
    const w = x ? 2.326 : 2.684;
    box(f, x, .176, .437, w, .018, 2.17, m.dark);
    for (const s of either) {
      box(f, x, .182, .437 + s * 1.04, w - .066, .021, .032, m.brass);
      box(f, x + s * (w / 2 - .048), .182, .437, .032, .022, 2.05, m.brass);
    }
  }
}

function canopyLights(site: Hotel, f: Face, w: number, count: number) {
  const { rect, quad, m } = site;
  const pitch = w / count, half = pitch * .463;
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * pitch;
    for (const s of either) {
      const l = s > 0 ? x : x - half, r = s > 0 ? x + half : x;
      const z1 = s > 0 ? .11 : .025, z2 = s > 0 ? .025 : .11;
      const y1 = s > 0 ? 4.202 : 4.334, y2 = s > 0 ? 4.334 : 4.202;
      quad(m.light, f(l, y1, z1), f(r, y2, z2), f(r, 5.209, z2), f(l, 5.209, z1));
      quad(m.brass, f(l, y1 - .035, z1), f(r, y2 - .035, z2), f(r, y2, z2), f(l, y1, z1));
      quad(m.opal, f(l, y1 - .035, z1), f(l, y1 - .035, -.078), f(r, y2 - .035, -.078), f(r, y2 - .035, z2));
      for (let j = 1; j < 4; j++) {
        const u = j * .046;
        quad(m.brass, f(l, y1 + u, z1 + .008), f(r, y2 + u, z2 + .008),
          f(r, y2 + u + .012, z2 + .008), f(l, y1 + u + .012, z1 + .008));
      }
    }
    rect(f, x + pitch * .488, 4.332, 5.225, pitch * .051, .033, m.brass);
  }
}

function guardian(site: Hotel, f: Face, s: number) {
  const { m, box, oval, g, rect } = site;
  const lion = offset(f, s * 6.101, 1.01);
  box(lion, 0, .495, 0, .886, .739, .968, m.stone);
  box(lion, 0, .849, 0, .972, .151, 1.03, m.trim);
  box(lion, 0, .263, 0, 1.038, .175, 1.097, m.trim);
  box(lion, 0, .726, 0, .924, .079, 1.008, m.trim);
  rect(lion, 0, .406, .623, .699, .49, m.trim);
  oval(lion(0, 1.323, -.107), .302, .449, .347, m.trim, 1);
  oval(lion(0, 1.697, .091), .347, .287, .31, m.trim, 1);
  oval(lion(-s * .037, 1.57, .326), .196, .086, .136, m.trim);
  oval(lion(-s * .037, 1.631, .394), .189, .042, .089, m.reveals);
  oval(lion(-s * .035, 1.737, .465), .101, .059, .067, m.reveals);
  oval(lion(s * .202, 1.056, .286), .159, .169, .158, m.stone, 1);
  for (const side of either) {
    const paw = s === side ? 1.185 : 1;
    oval(lion(side * .254, 1.153, -.186), .191, .254, .274, m.trim);
    oval(lion(side * .204, 1.247 + (paw - 1) / 2, .152), .11, .332, .134, m.trim, 1);
    oval(lion(side * .195, paw, .286), .136, .093, .163, m.trim);
    for (const k of [-1, 0, 1]) oval(lion(side * .195 + .072 * k, paw, .388), .048, .082, .093, m.trim);
    oval(lion(side * .102 - s * .037, 1.687, .382), .126, .084, .134, m.trim);
    oval(lion(side * .141 - s * .022, 1.786, .351), .054, .049, .047, m.reveals);
    g.beam(lion(side * .079, 1.811, .389), lion(side * .214, 1.868, .323), .058, m.trim);
    oval(lion(side * .243, 1.923, .115), .107, .133, .084, m.trim);
    oval(lion(side * .219, 1.466, .161), .081, .073, .085, m.stone);
  }
  for (let j = 0; j < 13; j++) {
    const t = j * .401 - .824;
    oval(lion(.323 * Math.cos(t), 1.709 + .316 * Math.sin(t), .035), .11, .117, .185, m.trim);
    if (j % 2) oval(lion(.301 * Math.cos(t), 1.712 + .301 * Math.sin(t), .202), .077, .09, .078, m.stone);
  }
}
