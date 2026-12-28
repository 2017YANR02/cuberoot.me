import { heritageFinish } from './space-bund-heritage-finish';
import { axis, lago, levels, octagon, spire } from './space-shanghai-bellagio-kit';
import { block, front, length, localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Bellagio Shanghai, hotel brochure (October 2022), frontal photograph p. 8.
// https://jyw.jdzu.edu.cn/_mediafile/jyw/_upload/uploadfile/53/Attachment/a83533652e.pdf#page=8
// The 2023 MGM fact sheet cover shows the returns and the octagon obliquely.
// Work on the modern hotel grid, clear of the old hospital and visitor drive.
const arrival = localFace(53.88, axis, -Math.PI / 2);
const pitch = 28.5 / 5;
const pair = [-1, 1] as const;
type Metalwork = { bronze: Members; granite: Members; edge: Members; glass: Members };

// Baked stone and metal are already behind most fitments. Only close
// the back on the freestanding parts above the terrace sill.
function slab(m: Members, f: Face, u: number, w: number, lo: number, hi: number,
  back: number, face: number, close = false, lampY?: number) {
  const ring = (d: number) => [
    f(u + w / 2, lo, d), f(u + w / 2, hi, d),
    f(u - w / 2, hi, d), f(u - w / 2, lo, d),
  ];
  const a = ring(back), b = ring(face);
  // Heritage wall lights use signed metres about UV (256, 256).
  if (lampY === undefined) m.quad(b[0], b[1], b[2], b[3], 1, 0, 0, 1);
  else m.quad(b[0], b[1], b[2], b[3], 256 + w / 2, 256 + lo - lampY, 256 - w / 2, 256 + hi - lampY);
  if (close) m.quad(a[3], a[2], a[1], a[0]);
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4;
    m.quad(a[j], a[k], b[k], b[j]);
  }
}

function lens({ bronze, glass }: Metalwork, f: Face, x: number, y: number, d: number, scale = 1) {
  const ring = (i: number, r: number, z: number) =>
    f(x + scale * r * Math.cos(i * Math.PI / 4), y + scale * r * Math.sin(i * Math.PI / 4), d + scale * z);
  const centre = f(x, y, d + scale * .085);
  for (let j = 0; j < 8; j++) {
    const a = ring(j, .079, .061), b = ring(j + 1, .079, .061);
    bronze.quad(ring(j, .114, -.012), ring(j + 1, .114, -.012), b, a);
    glass.triangle(a, b, centre);
  }
}

// Four axes, nine lights per blade above the balconies and three below.
// Upper spacing is 25.4 pixels per 440.5 pixel bay in the frontal survey.
function blade(m: Metalwork, x: number) {
  const { bronze, granite, edge } = m;
  const f: Face = (u, y, d) => arrival(x + u, y, d);
  slab(granite, f, 0, .839, 18.69, 22.431, .061, .342);
  slab(bronze, f, 0, .325, 19.37, 22.489, .323, .478);
  for (let j = 0; j < 9; j++) lens(m, f, 0, 22.382 - j * .329, .478);
  slab(granite, f, 0, 1.253, lago - .074, lago + .777, .009, .239, true);
  slab(edge, f, 0, .653, lago - .032, lago + .893, .228, .337, true);
  slab(granite, f, 0, .273, lago - .042, lago + 1.134, .213, .391, true);
  for (const s of pair) slab(edge, f, s * .418, .119, lago + .691, lago + .848, .075, .279, true);
  slab(granite, f, 0, .856, 7.593, 9.734, .063, .343);
  slab(bronze, f, 0, .357, 7.822, 9.141, .317, .444);
  for (let j = 0; j < 3; j++) lens(m, f, 0, 8.096 + j * .383, .444);
}

function bay({ bronze, edge }: Metalwork, x: number) {
  const f: Face = (u, y, d) => arrival(x + u, y, d);
  const sill = levels[4];
  // Wrap the existing balcony slab from below, stepping the bronze
  // fascia in twice. Its lowest return stays above the lower window.
  const fold = (h: number, half: number, d: number) => [
    f(-half, sill + h, .19), f(-half, sill + h, d),
    f(half, sill + h, d), f(half, sill + h, .19),
  ];
  let a = fold(-.655, 1.724, .204);
  for (const [h, half, d] of [
    [-.62, 1.729, .515], [-.564, 1.765, .567], [-.411, 1.765, .567],
    [-.36, 1.869, .664], [.088, 1.869, .664], [.139, 1.668, .208],
  ]) {
    const b = fold(h, half, d);
    for (let j = 0; j < 3; j++) bronze.quad(a[j], a[j + 1], b[j + 1], b[j]);
    a = b;
  }
  for (const s of pair) {
    const u = s * pitch * .559 / 2;
    // Splay the return onto the solid reveal. Centre the post on that
    // same line so neither end of the small rail projects beyond its seat.
    const x = (d: number) => u + s * .071 * (.648 - d) / (.648 - .041);
    bronze.strut(f(u, sill + 1.132, .648), f(x(.041), sill + 1.132, .041), .056);
    bronze.strut(f(x(.361), sill + .236, .361), f(x(.361), sill + 1.139, .361), .042);
  }
  // Stepped lintel over the first band of full-height glazing.
  slab(edge, f, 0, 4.496, 9.336, 9.641, -.393, .273);
  slab(bronze, f, 0, 4.648, 9.294, 9.382, .242, .354, true);
  for (const s of pair) {
    const u = s * 1.567;
    slab(bronze, f, u, .079, 5.742, 9.355, -.367, -.161);
    slab(bronze, f, s * 1.237, .043, 5.742, 9.355, -.369, -.278);
  }
}

function stays({ bronze }: Metalwork) {
  // The original six canopy rods end at d=.399. Offset the last pair
  // onto the adjacent stone cheek to clear the window.
  for (const s of pair) for (let j = 0; j < 3; j++) {
    const x = s * (2.568 + j * 5.13);
    const lug = j === 2 ? x + s * .373 : x;
    slab(bronze, arrival, lug, .277, 7.279, 7.615, .059, .169);
    // Seat all six edges within the old 103 mm square section.
    bronze.strut(arrival(lug, 7.479, .111), arrival(x, 7.4374, .459), .084, 6);
  }
}

function canopy({ bronze, glass }: Metalwork) {
  // The three original front strips end square. Seat the upper strip
  // against the cap of the box beam, then return all three to the wall.
  slab(bronze, arrival, 0, 26.027, 4.246, 4.716, 8.303, 8.394, true);
  for (const s of pair) {
    const rear = -.107, nose = 8.337; // Below the lintel the wall recedes to -.076.
    const side: Face = (u, y, d = 0) => arrival(s * (13.0445 + d), y, (rear + nose) / 2 - s * u);
    slab(bronze, side, 0, nose - rear + .056, 4.188, 4.737, -.131, -.046, true);
    for (const y of [4.23, 4.469, 4.687])
      slab(glass, side, 0, nose - rear, y - .042, y + .042, -.071, -.006);
    for (let j = 0; j < 3; j++) {
      const x = s * (2.568 + j * 5.13);
      // The innermost ends sit behind the existing raised lettering.
      slab(bronze, arrival, x, .25, 4.574, 4.816, 8.327, j ? 8.761 : 8.69, true);
      slab(bronze, arrival, x, .198, 4.79, 4.924, 8.273, 8.553, true);
    }
  }
}

function loggia(m: Metalwork) {
  const { granite, bronze, edge } = m;
  // Use the three actual recessed bays above the drive. The soffit
  // nests in their spandrel, below the existing suite balcony.
  const f = localFace(39.68, -2.17, -Math.PI / 2);
  const width = 13.84, y = levels[6];
  slab(edge, f, 0, width + .031, y - .201, y + .219, -.395, 1.789, true);
  for (const s of pair) {
    const x = s * width / 6;
    slab(granite, f, x, .989, lago - .029, y - .175, .048, 1.687);
    // Both capitals have four stacks of three, the outer pair lower.
    for (const i of [-1.5, -.5, .5, 1.5]) {
      const u = x + .217 * i, top = y - (Math.abs(i) > 1 ? .541 : .362);
      slab(bronze, f, u, .187, top - .457, top + .101, 1.662, 1.743);
      for (let j = 0; j < 3; j++) lens(m, f, u, top - j * .178, 1.743, .689);
    }
  }
  for (const i of [-1, 0, 1]) {
    const x = i * width / 3;
    slab(granite, f, x, width / 3 - .947, y - .19, y + .095, 1.776, 1.874);
    slab(edge, f, x, width / 3 - 1.081, y + .063, y + .273, 1.729, 1.957, true);
  }
}

function plinth(m: Members, f: Face, w: number, s: number, mitre: boolean) {
  // The octagon face is a chord. A square cutoff at its end leaves a
  // wedge of bare stone about 23 cm wide on the projecting bronze band.
  const section = (d: number) => {
    const end = w / 2 + (mitre ? d * Math.tan(Math.PI / 8) : -.031);
    const left = s < 0 ? -end : 1.467, right = s > 0 ? end : -1.467;
    return [
      f(right, 1.218, d), f(right, 1.398, d),
      f(left, 1.398, d), f(left, 1.218, d),
    ];
  };
  const a = section(.067), b = section(.321);
  m.quad(b[0], b[1], b[2], b[3]);
  for (let j = 0; j < 4; j++) {
    if (mitre && j === (s > 0 ? 0 : 2)) continue;
    const k = (j + 1) % 4;
    m.quad(a[j], a[k], b[k], b[j]);
  }
}

function sconce(m: Metalwork, f: Face, x: number) {
  const { bronze, glass, granite } = m;
  const y = 3.038, lo = 2.476, hi = 3.587;
  slab(granite, f, x, .739, 1.37, 5.16, .066, .303, false, y);
  // Fold the bronze around the end diffusers. A small frosted button
  // sits on the front, between the two chamfered edges of the hood.
  const shape = [[-.192, .289], [-.192, .481], [-.143, .538], [.143, .538], [.192, .481], [.192, .289]];
  const lower = shape.map(([u, d]) => f(x + u, lo, d));
  const upper = shape.map(([u, d]) => f(x + u, hi, d));
  for (let j = 1; j < shape.length; j++) {
    bronze.quad(lower[j - 1], lower[j], upper[j], upper[j - 1]);
    if (j > 1) {
      bronze.triangle(lower[0], lower[j], lower[j - 1]);
      bronze.triangle(upper[0], upper[j - 1], upper[j]);
    }
  }
  for (const h of [lo, hi]) slab(glass, f, x, .282, h - .017, h + .017, .311, .499, true);
  lens(m, f, x, y, .538, .617);
}

function corner(m: Metalwork, f: Face, w: number, i: number) {
  const { bronze } = m;
  for (const s of pair) {
    sconce(m, f, s * (w / 2 - .49));
    plinth(bronze, f, w, s, s > 0 ? i > 1 : i < 4);
    slab(bronze, f, s * 1.465, .102, .716, 4.849, -.129, .111);
    slab(bronze, f, s * 1.021, .048, .779, 4.818, -.081, -.016);
  }
  slab(bronze, f, 0, 3.041, .685, .793, -.139, .136);
  slab(bronze, f, 0, 3.04, 4.752, 4.914, -.136, .147);
  // The metalwork between the two windows follows the recessed band,
  // stopping short of the glazed opening at either edge.
  for (const y of [9.334, 10.334]) slab(bronze, f, 0, 2.893, y - .045, y + .045, -.12, .012);
  for (let j = -5; j <= 5; j++)
    bronze.strut(f(j * .251, 9.321, -.011), f(j * .251, 10.347, -.011), .029);
}

export const bellagio26: ShanghaiSite = {
  key: 'bellagioArrivalReliefs',
  ways: [],
  requires: [744266710],
  build(lots, material) {
    const { g, finish, group } = block('Bellagio arrival fittings', [-1597, 712], lots, material);
    const m = {
      bronze: new Members(g, heritageFinish(finish('patinated bronze', 0x382e2b, .59, .38, .032), 'bronze')),
      granite: new Members(g, heritageFinish(finish('stepped granite', 0xc7aa83, .047, .62, .118), 'column')),
      edge: new Members(g, heritageFinish(finish('ivory coping', 0xe0cfb6, .05, .54, .106), 'trim')),
      glass: new Members(g, finish('opal light', 0xffc375, .08, .44, 2.28)),
    };
    for (let j = 0; j < 4; j++) blade(m, (j - 1.5) * pitch);
    for (let j = -2; j <= 2; j++) bay(m, j * pitch);
    stays(m);
    canopy(m);
    loggia(m);
    const base = octagon(spire, 6.69);
    for (let i = 1; i <= 4; i++) {
      const a = base[i], b = base[i + 1];
      corner(m, front(a, b), length(a, b), i);
    }
    // Match the rotation applied to the original hotel before extraction.
    for (const batch of Object.values(m)) batch.flush(geometry => geometry.rotateY(.133));
    return group();
  },
};
