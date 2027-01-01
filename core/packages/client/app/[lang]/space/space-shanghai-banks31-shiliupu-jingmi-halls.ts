import { length, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { landingEnd, landingStart, platform } from './space-shanghai-banks31-shiliupu-jingmi-line';
import { jingmi, type Jingmi } from './space-shanghai-banks31-shiliupu-jingmi-kit';
import {
  eastLift, gallery, lookoutRail, ovalSection, vents, westLift, westOval,
} from './space-shanghai-banks31-shiliupu-jingmi-plan';
import { shade } from './space-shanghai-banks31-shiliupu-jingmi-shade';

function entry(k: Jingmi, g: Face, y: number, size: number) {
  const { white, frame, dark } = k;
  if (!y) k.pavingBlock(g, k.roof, 0, .318, .523, size * 2 + .366, 1.267);
  box(g, dark, 0, y + 1.611, .069, size * 2, 2.704, .256);
  box(g, k.lobby, 0, y + 1.638, .21, size * 2 - .121, 2.511, .166);
  for (const t of [-1, 0, 1])
    box(g, frame, t * size, y + 1.681, .312, .073, 2.664, .143);
  for (const s of [-1, 1])
    white.strut(g(.136 * s, y + 1.085, .402), g(.136 * s, y + 1.807, .402), .061, 6);
  box(g, frame, 0, y + 2.982, .278, size * 2 + .134, .141, .436);
  box(g, white, 0, y + 2.968, .643, size * 1.637, .082, .273);
}

function shaft(k: Jingmi, f: Face, w: number, d: number, height: number) {
  const { roof, timber, dark } = k;
  k.pavingBlock(f, dark, 0, height, 0, w, d);
  box(f, roof, 0, height + .042, 0, w + .359, .148, d + .337);
  box(f, k.white, 0, height + .118, 0, w - .285, .028, d - .331);
  for (let i = 0; i < 4; i++) {
    const g = shift(f, 0, 0, i * Math.PI / 2);
    const span = i % 2 ? d : w, n = Math.round(span / .218), u = (i % 2 ? w : d) / 2;
    for (let j = 0; j < n; j++) {
      const x = span * ((j + .5) / n - .5);
      box(g, timber, x, height * .51, u + .063, span * .678 / n, height - .025, .185);
    }
  }
}

// Two distinct above-ground buildings. The west one has a curved glass
// skirt with a timber core and a Y-shaped frame over the terrace.
function oval(k: Jingmi) {
  const { f, dark, white, frame } = k;
  const g = shift(f, ...westOval);
  const curve = (r: number): Plan => ovalSection(r).map(([u, d]) => planPoint(g, u, d));
  const ring = curve(0), rail = curve(.107);
  const pt = ([x, z]: Point, y: number): [number, number, number] => [x, y, z];
  k.foundation(curve(.097), .626, dark);
  k.slab(curve(-.023), .597, 2.942, k.lobby);
  k.slab(curve(.181), 3.491, .292, white);
  k.slab(curve(.111), 3.754, .121, k.roof);
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length, a = ring[i], b = ring[j];
    frame.strut(pt(a, .551), pt(a, 3.645), .096);
    dark.strut(pt(a, 3.092), pt(b, 3.092), .124);
    frame.strut(pt(rail[i], 3.696), pt(rail[i], 4.84), .049);
    frame.strut(pt(rail[i], 4.812), pt(rail[j], 4.812), .059);
    if (i % 3 === 1) frame.strut(pt(a, .356), pt(a, 3.526), .189);
  }
  const core = shift(g, westLift.u, westLift.d);
  entry(k, shift(g, -4.638, -.026, Math.PI / 2), 0, 1.037);
  shaft(k, core, westLift.width, westLift.depth, westLift.height);
  const rib = curve(-.637);
  const roofLine = rib.map(p => pt(p, 7.251));
  white.chain(roofLine, .222, 6, true);
  const centre = g(.076, 7.251, -.287);
  for (const index of [4, 18, 26, 36]) {
    const end = roofLine[index];
    white.strut(end, centre, .182, 6);
    white.strut(pt(rib[index], 3.778), end, .145, 6);
  }
  white.strut(g(.076, 3.785, -.287), centre, .271, 8);
  for (const end of [0, 21]) white.strut(g(.076, 5.619, -.287), roofLine[end], .17, 6);
}

function lookout(k: Jingmi) {
  const { dark, frame, timber, white, f } = k;
  // The deck opens out to the east between the two landing stations.
  const { u, d, height, width, depth } = gallery;
  k.pavingBlock(f, k.lobby, u, height, d, width - .283, depth - .246);
  k.pavingBlock(f, dark, u, .518, d, width, depth);
  box(f, white, 93.467, platform - .424, 33.54, 7.918, .267, 10.918);
  box(f, white, 94.719, platform - .237, 33.565, 5.678, .412, 10.462);
  box(f, k.pier, 94.808, platform - .069, 33.565, 5.408, .138, 10.448);
  const riverside = shift(f, u, d, -Math.PI / 2);
  for (const s of [-1, 1]) {
    for (const i of [-4, -3, -2, -1, 0, 1, 2, 3, 4]) {
      const x = i * 1.205;
      box(riverside, frame, x, 2.108, s * 3.498, .116, 3.716, .174);
      if (i % 2 === 0) k.pavingBlock(riverside, timber, x, 4.09, s * 3.628, .193, .183);
    }
    box(riverside, dark, 0, 3.277, s * 3.5, 10.168, .234, .132);
    sheet(frame, riverside, 1.153, 1.226, -4.889, 4.889, s * 3.516);
  }
  for (const a of [0, Math.PI]) {
    const g = shift(f, u, d, a);
    for (let i = -3; i <= 3; i++) box(g, frame, i * 1.108, 2.193, 5.019, .088, 3.367, .131);
  }
  shaft(k, shift(f, eastLift.u, eastLift.d), eastLift.width, eastLift.depth, eastLift.height);
  entry(k, shift(f, 97.034, 34.842, -Math.PI / 2), 0, 1.194);
  entry(k, shift(f, 95.983, 29.813), platform - .214, 1.019);
  const rail = (a: Point, b: Point) => {
    const w = length(a, b), n = Math.ceil(w / .167);
    const p = (t: number, h: number) =>
      f(a[0] + t * (b[0] - a[0]), platform + h, a[1] + t * (b[1] - a[1]));
    white.strut(p(0, .033), p(1, .033), .137);
    timber.strut(p(0, 1.137), p(1, 1.137), .099);
    for (let i = 0; i < n; i++)
      dark.strut(p(i / n, .044), p(i / n, 1.154), i % 7 ? .031 : .067);
  };
  rail([92.079, landingStart], [94.987, landingStart]);
  rail([lookoutRail, 29.531], [lookoutRail, landingEnd]);
  rail([lookoutRail, landingEnd], [92.079, landingEnd]);
}

export const jingmiHalls = jingmi('Halls', k => {
  oval(k);
  lookout(k);
  shade(k);
  for (const d of vents) {
    const g = shift(k.f, 16.263, d);
    shaft(k, g, 2.984, 3.242, 3.853);
    k.pavingBlock(g, k.roof, -1.226, 2.581, -3.723, 3.211, 2.812);
    k.pavingBlock(g, k.dark, -2.137, 2.346, -3.788, 1.689, 2.272);
    box(g, k.white, -1.227, 2.632, -3.726, 3.48, .163, 3.022);
  }
});
