import { hallKey, pavilions, type FuxingHall } from './space-shanghai-banks31-dongjiadu-fuxing-plan';
import { both, jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { between, counterclockwise, front, length, sides, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, turn } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { Vec3 } from './space-state';

// The light stone halls alternate with the black tower louvres between
// the five warehouses and Zhongshan South Road. The two pitches run all
// the way through the shorter east-west sections of the site.
// https://imagecloud.thepaper.cn/thepaper/image/268/51/728.jpg
// https://images.shobserver.com/img/2023/6/27/a04ac6be85d6423083ccf3f216ea4996.jpg
type Paint = StreetBlock['m'];
const mezzanine = 4.816;

function entrance(m: Paint, f: Face, w: number) {
  const half = Math.min(2.584, w / 2 - .059);
  sheet(m.door, f, .108, mezzanine - .171, -half, half, .11, 0, 0, 4, 1);
  for (let j = -2; j <= 2; j++)
    jamb(m.iron, f, half * j / 2, .097, mezzanine, .104, .197);
  panel(m.iron, 0, 3.219, .231, half * 2, .139, f);
  for (const s of both) {
    box(m.bronze, s * .171, 1.342, .332, .07, 1.173, .097, f);
    for (const y of [.863, 1.846]) box(m.bronze, s * .171, y, .221, .07, .079, .277, f);
  }
  box(m.iron, 0, 3.411, .716, half * 2 + .081, .143, 1.58, f);
  box(m.lamp, 0, 3.314, 1.213, half * 1.496, .071, .148, f);
  box(m.roof, 0, .048, .489, 2 * half, .187, 1.127, f);
}

function bay(m: Paint, f: Face, clear: number, top: number, door: boolean, fins: boolean) {
  const half = clear / 2, lower = mezzanine + .416;
  if (door) entrance(m, f, clear);
  else sheet(m.door, f, .34, mezzanine, -half, half, .047, 0, 0, 3, 1);
  sheet(m.glass, f, lower, top - .357, -half, half, .087, 0, 0, 4, 1);
  const n = Math.max(3, Math.round(clear / (fins ? .479 : .944)));
  for (let i = 1; i < n; i++) {
    const x = (i / n - .5) * clear;
    if (fins) jamb(m.iron, f, x, lower, top - .334, .129, .314);
    else panel(m.iron, x, (lower + top - .35) / 2, .14, .077, top - lower - .35, f);
    if (!door && (!fins || i % 3 === 0))
      panel(m.iron, x, 2.586, .147, .078, 4.514, f);
  }
  if (!door) panel(m.iron, 0, 3.539, .174, clear, .158, f);
  box(m.iron, 0, mezzanine + .101, .154, clear + .115, .654, .369, f);
  panel(m.bronze, 0, mezzanine + .334, .348, clear, .042, f);
  for (const s of both) {
    jamb(m.iron, f, s * (half + .031), .151, top - .313, .103, .249);
    jamb(m.stone, f, s * (half + .102), .117, top, .146, .561);
  }
}

function masonry(m: Paint, f: Face, x: number, width: number, top: number) {
  if (width <= .045) return;
  box(m.stone, x, top / 2 - .056, .223, width, top + .113, .496, f);
  for (let j = 0; j < 9; j++) {
    const y = .876 + .983 * j;
    if ((j + 2) % 3 === 1 && width > .816)
      panel(m.roof, x + width * (j === 5 ? .083 : -.238), y, .489, .101, .919, f);
  }
}

// Left and right roof edges follow the actual end faces. Paired peaks
// need a shared valley even when the end faces diverge.
function pitched(m: Paint, p: Plan, b: FuxingHall) {
  const { span, end, peaks, rise, eave } = b;
  const point = (j: number) => p[(end + j) % p.length];
  const west = length(point(2), point(3)), east = length(point(0), point(1));
  const at = (v: number, u: number, h: number): Vec3 => {
    const a = between(point(2), point(3), v / west);
    const q = between(point(1), point(0), v / east);
    const [x, z] = between(a, q, u);
    return [x, h, z];
  };
  const w = span / peaks, h = eave - .097;
  for (let i = 0; i < peaks; i++) {
    const left = i * w, right = left + w, mid = (left + right) / 2;
    for (const [a, u, q, v] of [[left, h, mid, h + rise], [mid, h + rise, right, h]]) {
      m.trim.quad(at(a, 0, u), at(a, 1, u), at(q, 1, v), at(q, 0, v));
      for (let j = 1; j <= 3; j++) {
        const t = j / 4, z = a * (1 - t) + q * t, y = u + (v - u) * t;
        m.stone.strut(at(z, 0, y), at(z, 1, y), .034, 3);
      }
    }
    m.stone.triangle(at(right, 0, h), at(left, 0, h), at(mid, 0, h + rise));
    m.stone.triangle(at(left, 1, h), at(right, 1, h), at(mid, 1, h + rise));
    for (const s of [0, 1])
      m.trim.chain([at(left, s, h), at(mid, s, h + rise), at(right, s, h)], .113, 4);
    m.trim.strut(at(mid, 0, h + rise), at(mid, 1, h + rise), .118, 4);
  }
  if (east - span > 4.9 && west - span > 4.9) {
    const f = front(point(2), point(3)), count = Math.floor(length(point(1), point(2)) / 4.3);
    for (let i = 0; i < count; i++) {
      const x = west / 2 - span - 2.957, z = -3.106 - i * 4.277;
      box(m.plant, x, eave + .541, z, 2.317, 1.129, 3.284, f);
      box(m.trim, x, eave + 1.147, z, 2.461, .146, 3.38, f);
      for (const s of both)
        box(m.iron, x, eave + 1.212, z + s * .786, 1.71, .135, 1.27, f);
    }
  }
}

function gables(m: Paint, b: FuxingHall, f: Face, width: number, side: number, door: boolean) {
  const w = b.span / b.peaks;
  for (let j = 0; j < b.peaks; j++) {
    const x = side * (w * (j + .5) - width / 2);
    const clear = Math.min(5.474, w * .623);
    bay(m, turn(f, x, 0, 0), clear, b.eave, door && j === 0, j % 2 !== 0);
    for (const s of both)
      masonry(m, f, x + s * (w + clear) / 4, (w - clear) / 2, b.eave);
  }
  const rest = width - b.span;
  if (rest < 2.731) {
    masonry(m, f, side * b.span / 2, rest, b.eave);
  } else {
    const w = rest - 1.718, x = side * b.span / 2;
    for (const s of both) masonry(m, f, x + s * (w + rest) / 4, .859, b.eave);
    sheet(m.plant, f, .647, b.eave - .714, x - w / 2, x + w / 2, .113);
    for (let j = 0; j <= 4; j++)
      jamb(m.iron, f, x + (j / 4 - .5) * w, .557, b.eave - .627, .141, .257);
  }
}

function pavilion(k: StreetBlock, b: FuxingHall) {
  const { m } = k;
  const p = counterclockwise(k.outline(b.way));
  k.footing(p, b.eave - .226, m.stone);
  k.slab(p, b.eave - .258, .154, m.roof);
  sides(p, (a, q, i, width) => {
    const f = front(a, q);
    const side = i === b.end ? 1 : i === (b.end + 2) % p.length ? -1 : 0;
    if (side) gables(m, b, f, width, side, b.lobby === i);
    else {
      const n = Math.max(1, Math.round(width / (i === b.lobby ? 5.35 : 6.757)));
      const w = width / n;
      for (let j = 0; j < n; j++) {
        const x = (j + .5 - n / 2) * w;
        const door = j === Math.floor(n / 2) && (i === b.lobby || width > 33);
        const clear = Math.min(5.822, w * (door ? .815 : j % 3 === 1 ? .713 : .594));
        bay(m, turn(f, x, 0, 0), clear, b.eave, door, i === b.lobby || j % 3 === 1);
        for (const s of both)
          masonry(m, f, x + s * (w + clear) / 4, (w - clear) / 2, b.eave);
      }
    }
    box(m.stone, 0, b.eave - .294, .237, width + .293, .421, .648, f);
    box(m.trim, 0, b.eave - .048, .169, width + .384, .096, .864, f);
    box(m.roof, 0, .054, .156, width + .247, .171, .729, f);
  });
  pitched(m, p, b);
}

export const fuxingHalls: ShanghaiSite = {
  key: hallKey, ways: pavilions.map(b => b.way),
  build(lots, material, font) {
    const k = streetBlock('Fuxing pavilions', [305, 3869], lots, material, font, 0xdad0bd, 'laminate', 'cladding');
    for (const b of pavilions) pavilion(k, b);
    return k.complete();
  },
};
