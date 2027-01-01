import { front, sides, type Face } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { gateBridge } from './space-shanghai-banks31-shiliupu-gucheng-bridge';
import { eastGateKey } from './space-shanghai-banks31-shiliupu-gucheng-bridge-plan';
import { office, type Office } from './space-shanghai-banks31-shiliupu-kit';

type Service = Office & { slate: Members; blue: Members; coral: Members; ivory: Members };
const curb = .164;

function disc(f: Face, m: Members, u: number, y: number, d: number, r: number, n: number) {
  const at = (i: number) => f(u + r * Math.cos(i * Math.PI * 2 / n), y + r * Math.sin(i * Math.PI * 2 / n), d);
  for (let i = 0; i < n; i++) m.triangle(f(u, y, d), at(i), at(i + 1));
}

function board(k: Service, f: Face) {
  const { dark, blue, ivory } = k, h = 2.907;
  box(f, k.frame, 0, h, .089, 1.562, .46, .076);
  box(f, blue, 0, h, .131, 1.519, .427, .032);
  k.sign(f, ivory, '公共厕所', -.451, h + .08, .154, .494, .124);
  k.sign(f, ivory, 'Toilet', -.451, h - .081, .154, .367, .101);
  for (const [i, x] of [-.028, .233, .531].entries()) {
    box(f, ivory, x, h, .153, i === 2 ? .317 : .239, .347, .022);
    const head = i === 2 ? x - .018 : x;
    disc(f, dark, head, h + .107, .182, .028, 9);
    const line = (a: number, b: number, u: number, y: number) =>
      dark.strut(f(x + a, h + b, .172), f(x + u, h + y, .172), .022);
    if (i === 2) {
      for (let j = 2; j < 10; j++) {
        const a = j * .521, b = a + .521;
        line(-.036 + .082 * Math.cos(a), -.046 + .082 * Math.sin(a),
          -.036 + .082 * Math.cos(b), -.046 + .082 * Math.sin(b));
      }
      line(-.018, .061, -.018, -.022);
      line(-.026, -.02, .065, -.02);
      line(.063, -.018, .107, -.104);
    } else {
      box(f, dark, x, h + .003, .172, .073, .126, .017);
      for (const side of [-1, 1]) {
        line(side * .023, -.045, side * .023, -.143);
        line(side * .043, .057, side * .068, -.045);
      }
      if (i) dark.triangle(f(x, h + .045, .184), f(x - .065, h - .069, .184), f(x + .065, h - .069, .184));
    }
  }
}

// The diamond heads of the metal leaves continue across the transom.
function grille(k: Service, f: Face, u: number, lo: number, hi: number, w: number, n: number) {
  box(f, k.dark, u, (lo + hi) / 2, .127, w, hi - lo, .041);
  const pitch = w / n;
  for (let i = 0; i <= n; i++) {
    const x = u + (i / n - .5) * w;
    box(f, k.frame, x, (hi + lo - .136) / 2, .158, .015, hi - lo - .136, .019);
    for (const side of [-1, 1]) {
      if (i + side < 0 || i + side > n) continue;
      k.frame.strut(f(x, hi - .142, .159), f(x + side * pitch, hi, .159), .012);
    }
  }
  for (let h = lo; h < hi - .116; h += .169) box(f, k.frame, u, h, .154, w, .014, .021);
}

function doorway(k: Service, f: Face) {
  const { frame, dark, coral } = k;
  k.pavingBlock(f, k.roof, 0, curb, 1.982, 4.439, 4.361);
  k.pavingBlock(f, k.pier, 0, curb + .029, .549, 2.126, 1.173);
  box(f, dark, 0, 1.219, .023, 1.806, 2.083, .098);
  grille(k, f, 0, 2.271, 2.625, 1.708, 16);
  for (const y of [2.238, 2.644]) box(f, frame, 0, y, .145, 1.873, .069, .109);
  for (let i = -2; i <= 2; i++) box(f, frame, i * .439, 1.218, .117, .046, 2.133, .084);
  box(f, k.lobby, 0, 1.228, .078, 1.697, 1.978, .028);
  for (const side of [-1, 1]) {
    const u = side * 1.352, x = side * 1.657;
    box(f, frame, u, 1.216, .081, .896, 2.051, .083);
    grille(k, f, u, 1.284, 2.139, .701, 6);
    box(f, frame, u, .666, .126, .712, .748, .042);
    for (const y of [.287, 1.045]) box(f, dark, u, y, .136, .702, .013, .019);
    coral.strut(f(u, 1.746, .159), f(u, 1.746, .181), .267, 12);
    disc(f, coral, u, 1.746, .183, .133, 12);
    k.sign(f, k.pier, '福', u, 1.746, .188, .151, .154);
    box(f, dark, x, 1.179, .141, .048, .217, .057);
    box(f, frame, x - side * .071, 1.193, .192, .163, .028, .046);
  }
  board(k, f);
}

function lights(k: Service, f: Face, x: number, w: number, outward = false) {
  const y = 2.126;
  box(f, k.dark, x, y, .041, w, .896, .108);
  box(f, k.slate, x, y + .475, .088, w + .3, .188, .226);
  box(f, k.pier, x, y - .458, .098, w + .092, .096, .174);
  const n = Math.round(w / .704);
  for (let i = 0; i < n; i++) {
    const u = x + (i / n - .5) * w;
    const g = shift(f, u + .043, .101, outward && !i ? .749 : 0);
    box(g, k.lobby, w / n / 2 - .033, y, 0, w / n - .089, .741, .026);
    for (const s of [0, 1]) box(g, k.dark, s * (w / n - .066), y, .022, .048, .754, .046);
  }
}

function maintenance(k: Service, f: Face) {
  k.pavingBlock(f, k.roof, 0, curb, 1.068, 17.825, 2.457);
  for (const x of [-6.319, 4.294]) {
    box(f, k.dark, x, 1.326, .044, 2.165, 2.331, .089);
    for (const s of [-1, 1]) {
      box(f, k.plant, x + s * .503, 1.322, .112, .983, 2.241, .087);
      for (let j = 0; j < 8; j++) box(f, k.slate, x + s * .498, .455 + j * .119, .169, .783, .054, .069);
      box(f, k.frame, x + s * .119, 1.298, .195, .047, .319, .062);
    }
    box(f, k.slate, x, 2.563, .392, 2.521, .131, .943);
  }
  for (const x of [-3.095, -.883, 1.329, 6.965]) lights(k, f, x, 1.813);
  for (const x of [-6.998, -4.071]) {
    box(f, k.frame, x, 3.243, -3.571, 2.242, .269, 3.4);
    box(f, k.ivory, x, 3.379, -3.571, 2.059, .114, 3.257);
    for (const d of [0, 1, -1]) box(f, k.frame, x, 3.449, -3.571 + d, 2.194, .058, .052);
  }
}

export const guchengServices: ShanghaiSite = {
  key: eastGateKey, ways: [694630324, 694630326],
  build(lots, material, font) {
    const anchor: [number, number] = [-827.4, 2559.6];
    const k = office('Gucheng park lodges', anchor, lots, material, font, 0xb4b2aa, 0x668c8b);
    const kit: Service = {
      ...k, slate: k.add(k.finish('Slate trim', 0x35393d, .29, .579, .062)),
      blue: k.add(k.finish('Enamel sign', 0x203859, .19, .427, .117)),
      coral: k.add(k.finish('Red paper', 0xb42a31, .052, .766, .138)),
      ivory: k.add(k.finish('Pictograms', 0xe8e5cf, .138, .581, .245)),
    };
    const brick = k.add(exteriorFinish(k.finish('Grey stock brick', 0x91877d, .034, .733, .058), 'brick'));
    for (const way of [694630324, 694630326]) {
      const ring = k.outline(way);
      k.foundation(ring, 3.146, brick);
      k.slab(ring, 3.139, .102, k.roof);
      sides(ring, (a, b, i, w) => {
        const f = front(a, b);
        box(f, kit.slate, 0, 3.161, .041, w + .214, .156, .208);
        box(f, k.roof, 0, .147, .029, w, .417, .071);
        if (way === 694630324) {
          if (i === 4) maintenance(kit, f);
          else for (let j = 0; j < Math.floor(w / 2.9); j++) lights(kit, f, (j - Math.floor(w / 2.9) / 2 + .5) * 2.9, 1.811);
        } else if (i === 3) {
          doorway(kit, f);
          for (const s of [-1, 1]) lights(kit, f, 3.272 * s, 1.986, s === 1);
        } else for (const s of [-1, 1]) lights(kit, f, w * .23 * s, w * .365);
      });
    }
    gateBridge(k, anchor, kit.coral);
    return k.complete();
  },
};
