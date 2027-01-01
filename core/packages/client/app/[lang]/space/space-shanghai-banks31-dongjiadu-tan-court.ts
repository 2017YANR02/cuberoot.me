import type { Material } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import type { Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import {
  annexWay, court, courtKey, deck, fences, netHalf, pond,
} from './space-shanghai-banks31-dongjiadu-tan-court-plan';
import { ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { between, block, front, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, post, top } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

function paint({ g, finish }: ReturnType<typeof block>) {
  const batch = (mat: Material) => new Members(g, mat);
  const m = {
    brick: batch(heritageFinish(finish('Annex walls', 0xad806e, .041, .732, .087), 'brick')),
    cap: batch(exteriorFinish(finish('Sandstone', 0xc0b09b, .072, .683, .083), 'cladding')),
    slate: batch(heritageFinish(finish('Grey hip', 0x645d59, .087, .566, .072), 'slate')),
    wire: batch(finish('Vinyl mesh', 0x253e31, .277, .618, .051)),
    metal: batch(finish('Fascia', 0x756f66, .419, .441, .112)),
    glass: batch(curtain(finish('Street windows', 0x637675, .315, .207, .001), 'residence')),
    white: batch(finish('Court markings', 0xe5e6da, .041, .813, .196)),
    green: batch(exteriorFinish(finish('Outer court', 0x58735f, .064, .886, .072), 'tarmac')),
    blue: batch(exteriorFinish(finish('Inner court', 0x526d87, .052, .867, .069), 'tarmac')),
    water: batch(finish('Garden pool', 0x3d5046, .338, .212, .001)),
    wood: batch(exteriorFinish(finish('Wood landing', 0x91694a, .086, .619, .111), 'timber')),
    light: batch(finish('Bollard diffusers', 0xffdfa9, .082, .462, 1.194)),
  };
  reflectivePool(m.water.material);
  return m;
}
type Paint = ReturnType<typeof paint>;
function axis(b: Survey) {
  return localFace(b.centre[0] - court.centre[0], b.centre[1] - court.centre[1], b.angle);
}

// Current aerial shows a blue playing area and green runoff.
// https://www.itftennis.com/media/7221/2025-rules-of-tennis-english.pdf#page=5
function markings(m: Paint) {
  const f = axis(court), y = court.h;
  const x = 10.97 / 2, singles = 8.23 / 2, z = 23.77 / 2;
  // Keep the tarmac shader on the horizontal face. The short exposed
  // return beside each opening uses the same stone as the fence plinth.
  box(m.cap, 0, y - .203, 0, court.w + .205, .361, court.d + .205, f);
  top(m.green, -court.w / 2 - .101, court.w / 2 + .101, -court.d / 2 - .101, court.d / 2 + .101, y - .011, f);
  top(m.blue, -x, x, -z, z, y, f);
  const h = y + .009;
  for (const s of both) {
    const line = (u: number, span: number, width: number) =>
      top(m.white, s * u - width / 2, s * u + width / 2, -span, span, h, f);
    line(x - .026, z - .08, .052);
    line(singles - .025, z - .08, .05);
    top(m.white, -x, x, s * (z - .04) - .04, s * (z - .04) + .04, h, f);
    top(m.white, -singles + .05, singles - .05, s * 6.375 - .025, s * 6.375 + .025, h, f);
    top(m.white, -.025, .025, s * (z - .13) - .05, s * (z - .13) + .05, h, f);
  }
  top(m.white, -.025, .025, -6.35, 6.35, h, f);

  const high = (u: number) => y + .914 + .156 * (u / netHalf) ** 2;
  for (const s of both) {
    const u = s * netHalf;
    post(m.wire, u, y + .524, 0, .062, 1.182, 8, .062, f);
    post(m.metal, u, y + 1.109, 0, .071, .056, 8, .063, f);
    post(m.metal, u, y + .084, 0, .092, .168, 8, .092, f);
  }
  for (let i = -8; i < 8; i++) {
    const a = i * netHalf / 8, b = (i + 1) * netHalf / 8;
    m.white.strut(f(a, high(a) - .029, 0), f(b, high(b) - .029, 0), .061, 4, .028);
    for (let j = 1; j <= 9; j++) {
      const v = j / 10;
      m.wire.strut(f(a, y + v * (high(a) - y), 0), f(b, y + v * (high(b) - y), 0), .012);
    }
  }
  for (let i = -63; i <= 63; i++) {
    const a = netHalf * i / 64;
    m.wire.strut(f(a, y + .012, 0), f(a, high(a), 0), .012);
  }
  box(m.white, 0, y + .445, 0, .059, .907, .051, f);
}

function chainLink(m: Paint, span: typeof fences[number]) {
  const f = axis(span), { h, w } = span;
  const y = court.h;
  const n = Math.ceil(w / 3.611);
  box(m.cap, 0, y - .124, 0, w - .072, .457, .149, f);
  for (let i = 0; i <= n; i++) {
    const u = w * (i / n - .5);
    if (i === 0 && !span.gate) continue;
    post(m.wire, u, y + h / 2, 0, .058, h + .032, 6, .058, f);
    post(m.metal, u, y + h + .036, 0, .067, .068, 6, .037, f);
  }
  for (const v of [.156, h - .057]) box(m.wire, 0, y + v, 0, w, .072, .082, f);
  for (const s of both) {
    const a = w / 2, low = y + .153, high = y + h - .049;
    // Each wire runs through the intermediate posts. Clip its ends
    // to the actual sill, cap and corner posts so the gates stay open.
    for (let u = -a - high + low + .111; u < a - .061; u += .291) {
      const p = Math.max(-a, u), q = Math.min(a, u + high - low);
      if (q - p > .024)
        m.wire.strut(f(p * s, low + p - u, s * .008), f(q * s, low + q - u, s * .008), .013);
    }
  }
}

function lilyPond(m: Paint) {
  const p = axis(pond), { w, d } = pond;
  top(m.water, -w / 2 + .243, w / 2 - .243, -d / 2 + .243, d / 2 - .243, .051, p);
  const f = axis(deck);
  for (const s of both) {
    box(m.cap, s * (w / 2 - .156), pond.h - .219, 0, .312, .438, d - .624, p);
    box(m.cap, 0, pond.h - .219, s * (d / 2 - .156), w, .438, .312, p);
    for (let j = 0; j < 7; j++)
      box(m.metal, s * (w / 2 - .148), pond.h + .003, (j - 3) * 1.039, .309, .009, .021, p);
    box(m.wood, s * 2.691, deck.h - .113, 0, .145, .126, deck.d - .026, f);
    const x = s * 3.449;
    post(m.metal, x, .486, 1.168, .086, .69, 7, .086, f);
    post(m.light, x, .794, 1.168, .098, .194, 7, .099, f);
    post(m.wire, x, .921, 1.168, .136, .082, 7, .091, f);
  }
  box(m.wood, 0, deck.h - .371, 0, deck.w - .049, .588, deck.d - .031, f);
  const pitch = deck.d / 22;
  for (let i = 0; i < 22; i++) {
    const v = (i - 10.5) * pitch;
    box(m.wood, 0, deck.h - .047, v, deck.w, .094, pitch - .009, f);
    for (const s of both) top(m.metal, s * 3.747 - .014, s * 3.747 + .014, v - .012, v + .012, deck.h + .004, f);
  }
}

const eaves = 6.811;
function hipRoof(m: Paint, outline: Plan) {
  const a = between(outline[0], outline[1], .5);
  const b = between(outline[2], outline[3], .5);
  const point = (t: number) => {
    const [x, z] = between(a, b, t);
    return [x, 9.731, z] as [number, number, number];
  };
  const foot = (i: number) => [outline[i][0], eaves, outline[i][1]] as [number, number, number];
  for (const i of [0, 2]) {
    const cap = point(i === 0 ? .235 : .765);
    const end = point(i === 0 ? .765 : .235);
    const left = foot(i), right = foot(i + 1);
    m.slate.triangle(right, left, cap, 0, 0, 12.4, 0, 6.2, 5.131);
    m.slate.quad(right, cap, end, foot(2 - i), 0, 0, 21.967, 6.881);
    for (const u of [left, right]) m.metal.strut(u, cap, .184, 7);
  }
  m.metal.strut(point(.234), point(.766), .182, 7);
}

function streetDoor(m: Paint, f: Face) {
  box(m.cap, 0, -.193, .704, 4.812, .578, 1.548, f);
  sheet(m.glass, f, .087, 3.062, -1.893, 1.893, .082, 0, 0, 4, 1);
  box(m.metal, 0, 3.404, .891, 4.679, .164, 2.002, f);
  box(m.cap, 0, 3.537, .914, 4.888, .134, 2.044, f);
  panel(m.metal, 0, 1.597, .133, .055, 3.018, f);
  for (const s of both) {
    box(m.cap, s * 2.034, 1.617, .128, .299, 3.464, .435, f);
    box(m.metal, s * 1.028, 1.571, .157, .094, 3.018, .072, f);
    box(m.metal, s * .136, 1.281, .168, .055, .821, .081, f);
    box(m.light, s * 2.013, 2.426, .369, .166, .336, .072, f);
    m.metal.strut(f(s * 1.875, 4.109, .041), f(s * 1.875, 3.557, 1.755), .047, 6);
  }
}

function southAwning(m: Paint, f: Face) {
  const y = (v: number) => 3.817 - v * .144;
  for (const s of both) {
    const x = s * 5.075;
    box(m.metal, x, 1.564, 2.875, .177, 3.591, .177, f);
    m.metal.strut(f(x, 2.387, 2.875), f(x, y(1.978), 1.978), .126);
  }
  box(m.metal, 0, y(2.875) - .103, 2.875, 10.896, .193, .133, f);
  const u = 5.442, lo = 3.114;
  m.blue.quad(f(-u, y(lo), lo), f(u, y(lo), lo), f(u, y(0), 0), f(-u, y(0), 0), 0, 0, 10.884, lo);
  m.cap.quad(f(u, y(lo) - .034, lo), f(-u, y(lo) - .034, lo),
    f(-u, y(0) - .034, 0), f(u, y(0) - .034, 0));
  box(m.metal, 0, y(lo) - .021, lo, 2 * u, .093, .064, f);
  for (let i = -7; i <= 7; i++) {
    const x = i * u / 7;
    m.metal.strut(f(x, y(0), -.009), f(x, y(lo), lo), .052);
  }
}

function annex(m: Paint, k: ReturnType<typeof block>) {
  const plan = ring(k.outline(annexWay));
  k.g.extrude({ points: plan }, -.422, eaves + .422, m.brick.material);
  hipRoof(m, plan);
  sides(plan, (a, b, i, w) => {
    const f = front(a, b), bays = i % 2 === 1 ? 7 : 4;
    box(m.cap, 0, .093, .097, w + .267, .841, .233, f);
    box(m.cap, 0, 3.539, .096, w + .169, .232, .178, f);
    box(m.cap, 0, eaves - .251, .127, w + .324, .362, .344, f);
    box(m.metal, 0, eaves - .082, .326, w + .759, .169, .231, f);
    for (const s of both)
      box(m.cap, s * (w / 2 - .228), eaves / 2, .015, .499, eaves, .311, f);
    for (let j = 0; j < bays; j++) {
      const x = w * ((j + .5) / bays - .5);
      for (const y of [.817, 4.105]) {
        if (i === 1 && j === 3 && y < 2) continue;
        sheet(m.glass, f, y, y + 1.932, x - .935, x + .935, .055, 0, 0, 3, 1);
        for (const s of both) {
          panel(m.metal, x + s * .282, y + .963, .083, .062, 1.958, f);
          box(m.cap, x, y + .969 + s * .997, .124, 2.086, .132, .271, f);
        }
        panel(m.metal, x, y + 1.438, .087, 1.887, .065, f);
      }
    }
    if (i === 1) streetDoor(m, f);
    if (i === 2) southAwning(m, f);
  });
}

export const tanCourt: ShanghaiSite = {
  key: courtKey, ways: [annexWay],
  build(lots, material) {
    const k = block('Shanghai Tan court', court.centre, lots, material);
    const m = paint(k);
    annex(m, k);
    markings(m);
    for (const f of fences) chainLink(m, f);
    lilyPond(m);
    for (const v of Object.values(m)) v.flush();
    return k.group();
  },
};
