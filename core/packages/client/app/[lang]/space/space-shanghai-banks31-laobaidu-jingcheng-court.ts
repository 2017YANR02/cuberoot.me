import { bureauBikes } from './space-shanghai-banks31-laobaidu-bureau-bikes';
import { carRow } from './space-shanghai-banks31-laobaidu-cars';
import { digit, glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { at, both, frame, rail, right, type JcKit } from './space-shanghai-banks31-laobaidu-jingcheng-kit';
import { jingcheng } from './space-shanghai-banks31-laobaidu-jingcheng-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { sheet } from './space-shanghai-residential';

const { booth, bikes, ramp, trees, beds, east, parking } = jingcheng;
const street = at(east, 0, right);

// The turn-in and the hotel share the Pucheng Road kerb. Keep a
// continuous pedestrian aisle between the parking row and the street.
export function dropOff(k: JcKit) {
  const { box, stone, ivory, charcoal, aluminium } = k;
  box(stone, street, .104, -.376, 4.38, 48.364, .392, 8.766);
  const pitch = 2.677;
  for (const [a, n] of [[-17.462, 3], [1.469, 7]]) {
    for (let i = 0; i <= n; i++) {
      const u = a + pitch * (i - .5);
      box(ivory, street, u, .015, 4.937, .091, .017, 5.471);
      if (i === n) continue;
      box(ivory, street, u + pitch / 2, .015, 2.276, pitch - .094, .017, .106);
      for (const s of both) {
        const x = u + pitch / 2 + s * .714;
        box(charcoal, street, x, .023, 2.867, .612, .141, .201);
        box(aluminium, street, x, .157, 2.857, .333, .022, .172);
      }
    }
  }
  for (let i = 0; i < 24; i++) box(aluminium, street, -23.225 + i * 2.022, .016, 1.089, .024, .012, 2.157);
  carRow({ ...k, frame: street, at: (u, d, a = 0) => at(east + d, -u, right + a) }, parking);
}

// The gate photo locates the residential entrance at no. 37 on the
// Zhangjiabang side, clear of the separate hotel entrance.
// https://imgcdn.gpai.net/upload/courtfile/2019-1/201901140919079124.jpg
export function guard(k: JcKit) {
  const { box, charcoal, paint, ivory, aluminium, enamel, stone, lamp } = k;
  const [x, z, a, b] = booth, w = a - x, d = b - z, centre = (x + a) / 2;
  const front = at(centre, b), back = at(centre, z, Math.PI);
  box(paint, front, 0, -.375, -d / 2, w, 3.741, d);
  box(stone, front, 0, -.369, -.693, w + .748, .431, d + 1.968);
  box(stone, front, 0, 3.329, -d / 2, w + .255, .158, d + .229);
  box(paint, front, 0, 3.469, -d / 2, w + .504, .277, d + .501);
  for (const f of [front, back]) {
    windowBay(k, f, -.546, 1.017, 3.228, 1.872, 4, 1, enamel, true);
    for (const h of [1.019, 2.458, 2.849]) box(enamel, f, -.546, h, .091, 3.266, .065, .048);
    box(stone, f, -.546, .923, .056, 3.516, .117, .282);
    rail(k, f, 0, 3.729, .091, w + .144, 29);
    box(lamp, f, -.694, 3.278, .173, 1.352, .076, .161);
  }
  for (const s of both) {
    const side = at(centre + s * w / 2, z + d / 2, s * right);
    windowBay(k, side, -.55 * s, 1.058, 1.479, 1.842, 2, 4, enamel, true);
    windowBay(k, side, .924 * s, .147, 1.154, 2.681, 2, 6, charcoal, true);
    box(aluminium, side, .793 * s, .839, .147, .063, .864, .06);
    rail(k, side, 0, 3.728, .066, d + .113, 18);
  }
  const u = 1.944;
  for (const [i, y] of [2.89, 2.461, 1.872].entries()) {
    box(aluminium, front, u, y - .201, .061, 1.106, .415, .139);
    box(ivory, front, u, y - .183, .133, 1.063, .379, .029);
    if (i === 2) for (let j = 0; j < 4; j++) box(stone, front, u, y + .104 - j * .068, .151, .659, .013, .016);
  }
  k.label(charcoal, front, '张家', u - .308, 2.981, .169, .259, .119);
  glyph(charcoal, front, '浜', u - .09, 2.981, .169, .127);
  glyph(charcoal, front, '路', u + .053, 2.981, .169, .127);
  for (const [i, n] of [3, 7].entries()) digit(charcoal, front, n, u + .173 + i * .081, 2.981, .169, .116);
  glyph(charcoal, front, '弄', u + .383, 2.981, .169, .127);
  sheet(charcoal, front, 2.749, 2.875, u - .223, u - .201, .17);
  box(charcoal, front, u - .098, 2.801, .17, .086, .021, .013);
  digit(charcoal, front, 5, u + .037, 2.809, .17, .132);
  k.label(charcoal, front, '号', u + .177, 2.809, .17, .131, .121);
  for (const [i, ch] of (['京', '城', '大', '厦'] as const).entries())
    glyph(charcoal, front, ch, u + .213 * (i - 1.5), 2.478, .169, .17);
  bureauBikes(k, bikes);
}

// The garage canopy emerges from the planted wedge. The route passes
// along its west face, not over the green roof.
// https://imgcdn.gpai.net/upload/courtfile/2019-1/201901140918599082.jpg
function garage(k: JcKit) {
  const { box, leaves, charcoal, stone, enamel, aluminium } = k;
  const [x, z, a, b] = ramp, c = (x + a) / 2, r = (a - x) / 2, bend = -6.613, eave = 1.314;
  const tip = (u: number, h: number, v: number) => frame(u, h, v);
  const head = eave + .917;
  leaves.quad(tip(x, head, bend), tip(x, .116, b), tip(a, .116, b), tip(a, head, bend));
  box(stone, frame, c, -.371, (z + b) / 2, a - x, .481, b - z);
  for (const s of both) {
    const u = c + r * s;
    const p = tip(u, .093, bend), q = tip(u, .093, b), m = tip(u, .116, b), n = tip(u, head, bend);
    if (s > 0) stone.quad(q, p, n, m);
    else stone.quad(p, q, m, n);
    stone.strut(n, m, .136, 6);
    box(charcoal, frame, u, .072, (bend + z) / 2, .136, eave, bend - z);
    box(aluminium, frame, u, eave - .096, (bend + z) / 2, .147, .173, bend - z);
    for (let j = 1; j < 5; j++)
      box(aluminium, frame, u, .036, bend + j * 2.568, .131, head - j * .407, .141);
  }
  const arc = (i: number, d: number) => tip(c - Math.cos(i * Math.PI / 14) * r,
    eave + Math.sin(i * Math.PI / 14) * 1.367, d);
  for (const d of [z, bend]) {
    box(charcoal, frame, c, .047, d, r * 2, eave, .168);
    for (let i = 0; i < 14; i++) {
      const a = arc(i, d), b = arc(i + 1, d), p = tip(c, eave, d);
      if (d === bend) enamel.triangle(p, b, a);
      else enamel.triangle(p, a, b);
    }
  }
  for (let i = 0; i < 14; i++)
    enamel.quad(arc(i, bend), arc(i + 1, bend), arc(i + 1, z), arc(i, z));
  for (let j = 0; j <= 5; j++)
    aluminium.chain(Array.from({ length: 15 }, (_, i) => arc(i, z + j * (bend - z) / 5)), .073);
}

export function garden(k: JcKit) {
  const { box, charcoal, leaves, stone, ivory, site } = k;
  const tree = courtyardTrees(site, 'Garden trees', 0x475637, .017, .786);
  box(stone, frame, -18.463, -.381, 14.011, 59.832, .396, 69.35);
  for (const [x, z, a, b] of beds) {
    const u = (x + a) / 2, v = (z + b) / 2, w = a - x, d = b - z;
    box(stone, frame, u, -.348, v, w, .604, d);
    box(leaves, frame, u, .196, v, w - .225, .318, d - .231);
    const along = w > d;
    for (const s of both)
      box(leaves, frame, u + (along ? 0 : s * (w / 2 - .673)), .428, v + (along ? s * (d / 2 - .751) : 0),
        along ? w - .811 : .934, .224, along ? .927 : d - .784);
  }
  for (let j = 0; j < 11; j++) {
    box(j % 2 ? charcoal : ivory, frame, -30.436, .011, 11.621 - j * 2.849, .166, .139, 2.841);
    box(ivory, frame, -24.07, .013, 12.718 - j * 2.949, .091, .022, 1.879);
  }
  trees.forEach(([x, z], i) => {
    if (i < 3) {
      box(charcoal, frame, x, .011, z, 1.635, .072, 1.585);
      box(leaves, frame, x, .068, z, 1.431, .084, 1.451);
    }
    tree([...frame(x, i < 3 ? .134 : .49, z), 4.213 + Math.cos(i * 2.28) * .676,
      6.219 + 1.324 * Math.sin(i * 4.79), 3.071, 2.678, .558 * i, i % 2 ? 2 : 1, 41711 + i]);
  });
  garage(k);
}
