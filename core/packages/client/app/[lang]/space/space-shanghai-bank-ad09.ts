import { between, block, front, length, scaled, type Face, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pair, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jiyang No. 1 Village, No. 8, Lane 95 Jiyang Road. Southern Y-plan block.
// https://www.openstreetmap.org/way/862247294
// https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=219532&y=107169&z=18
// Baidu street panoramas 09000300122001021126155455O and 09000300121708281504457565B:
// west gable slot windows, triangular dormer, enclosed south-facing balconies.
// The nearby existing section at No. 19, Lane 170 Xiying Road gives 2.8 m
// storeys. Transfer its estate palette and pitch, not the proposed lift.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
const way = 862247294, base = .35, pitch = 2.8, eave = base + pitch * 6, bottom = -.49;

function finishes(site: ReturnType<typeof block>) {
  const { g, finish } = site;
  return {
    cream: new Members(g, exteriorFinish(finish('Wheat render', 0xe7d6a8, .02, .842, .093), 'dash')),
    red: new Members(g, exteriorFinish(finish('Lower ochre render', 0xae5749, .012, .88, .053), 'dash')),
    tile: new Members(g, exteriorFinish(finish('Clay tiles', 0x9e4638, .037, .765, .047), 'tile')),
    stone: new Members(g, finish('Concrete sills', 0x96948c, .022, .84, .041)),
    sash: new Members(g, finish('Powder coated frames', 0xf3eedc, .239, .431, .087)),
    dark: new Members(g, finish('Deep reveals and grilles', 0x2b414c, .175, .49, .024)),
    glass: new Members(g, architecturalGlass(finish('Enclosed verandas', 0x82a6b8, .24, .178, .003))),
    amber: new Members(g, finish('Lit curtains', 0xffcb90, .023, .49, .751)),
    light: new Members(g, finish('Stair lights', 0xe1f0ff, .036, .37, .95)),
  };
}
type Paint = ReturnType<typeof finishes>;
type Unit = [offset: number, width: number, kind?: 'slot' | 'stair' | 'bay' | 'landing'];

// Read along each face from the left, seen from outdoors. The three
// ends differ: ventilation slit to the road, larger rooms to the river.
const bays: Unit[][] = [
  [[-.23, 1.57], [.036, 1.02, 'landing'], [.249, .96, 'slot']],
  [[-.179, 1.36], [.211, 1.29, 'slot']],
  [[-.137, 1.03, 'slot']],
  [[-.218, 1.66], [.165, 3.14, 'bay']],
  [[-.163, 1.654, 'stair'], [.236, 1.16, 'landing']],
  [[-.242, 1.497], [.158, 3.19, 'bay']],
  [[-.205, 1.664], [.171, 1.481, 'landing']],
  [[-.069, 3.786, 'bay']],
  [[-.164, .962, 'slot']],
];

function windowLight(m: Paint, f: Face, u: number, w: number, lo: number, hi: number,
  seed: number, bay: boolean, door: boolean, slot: boolean) {
  const a = u - w / 2, b = u + w / 2;
  const lit = door || seed === 3 || seed === 11 ? m.light : seed % 5 === 1 || seed === 7 ? m.amber : m.dark;
  const plane = bay ? .853 : door ? -.343 : -.142;
  const back = bay ? -.233 : -.693;
  reveal(m.stone, f, a, b, lo, hi, back - .009);
  pane(lit, f, a, b, lo, hi, back);
  if (!slot) {
    const drop = .12 + .057 * (seed % 7);
    pane(seed % 2 ? m.cream : m.stone, f, a, a + w * drop, lo, hi - .108, back + .079);
    pane(m.dark, f, a, b, lo, lo + (door ? .144 : .284), back + .13);
    if (lit !== m.dark) pane(lit, f, a, b, hi - .338, hi - .055, plane - .089);
  }
  pane(m.glass, f, a, b, lo, hi, plane);
  const n = bay ? 4 : slot ? 1 : 2;
  const frame = seed % 4 === 1 && bay ? m.dark : m.sash;
  for (let i = 0; i <= n; i++) {
    const x = a + .025 + i / n * (w - .05);
    if (slot || (i > 0 && i < n && !bay)) pane(frame, f, x - .026, x + .026, lo, hi, plane + .048);
    else frame.strut(f(x, lo, plane + .025), f(x, hi, plane + .025), .055);
  }
  const bars = slot ? [hi - .024] : [lo + .029, hi - .32, hi - .023];
  for (const y of bars) {
    if (bay || door) frame.strut(f(a, y, plane + .031), f(b, y, plane + .031), .051);
    else pane(frame, f, a, b, y - .026, y + .026, plane + .052);
  }
  if (!door && !bay) {
    box(m.stone, f, u, lo - .039, -.017, w + .119, .084, .262);
  }
  if (!bay) {
    if (slot && (seed % 2 || seed === 0)) {
      m.stone.quad(f(a - .081, hi + .019, .343), f(b + .081, hi + .019, .343),
        f(b + .081, hi + .144, .001), f(a - .081, hi + .144, .001));
      m.sash.strut(f(a - .081, hi + .019, .343), f(b + .081, hi + .019, .343), .046);
    }
    return;
  }
  const finish = lo < base + 2 * pitch ? m.red : m.cream;
  box(finish, f, u, lo - .424, .402, w + .128, .842, .943);
  box(m.stone, f, u, lo - .827, .446, w + .239, .125, 1.035);
  box(m.sash, f, u, hi + .094, .414, w + .164, .194, .987);
  for (const s of pair) {
    const x = u + s * w / 2;
    const end: Face = (v, y, d = 0) => f(x + s * d, y, plane / 2 - s * v);
    pane(m.glass, end, -plane / 2, plane / 2, lo, hi);
    frame.strut(end(.012, lo), end(.012, hi), .048);
    frame.strut(end(-plane / 2, hi - .32), end(plane / 2, hi - .32), .044);
  }
  if (seed === 16 || seed === 1 || seed === 7 || seed === 9) {
    const left = a - .105, right = b + .105;
    m.cream.quad(f(left, hi - .079, 1.493), f(right, hi - .079, 1.493),
      f(right, hi + .153, plane), f(left, hi + .153, plane));
    m.sash.strut(f(left, hi - .079, 1.493), f(right, hi - .079, 1.493), .079);
    for (const x of [left, u, right]) {
      m.stone.strut(f(x, hi - .079, 1.493), f(x, hi + .166, plane), .044);
    }
  }
  if (seed % 3 === 0) {
    const y = lo + .521;
    for (const s of pair) {
      const x = u + s * w * .3;
      m.dark.strut(f(x, y + .61, plane), f(x, y, 1.62), .035);
    }
    m.sash.strut(f(a + .062, y, 1.62), f(b - .062, y, 1.62), .036);
  }
}

function condenser(m: Paint, f: Face, x: number, y: number) {
  box(m.sash, f, x, y, .227, .778, .503, .368);
  pane(m.dark, f, x - .304, x + .139, y - .188, y + .184, .418);
  for (let i = -2; i <= 2; i++) {
    const h = y + i * .068;
    pane(m.stone, f, x - .295, x + .126, h, h + .023, .428);
  }
  for (const s of pair) {
    const u = x + s * .296;
    m.dark.strut(f(u, y - .411), f(u, y - .22, .413), .047);
  }
}

function walls(m: Paint, ring: Plan) {
  for (let i = 0; i < 9; i++) {
    const a = ring[i], b = ring[(i + 1) % 9];
    const f = front(a, b), width = length(a, b);
    for (let k = 0; k < 6; k++) {
      const y = base + k * pitch, finish = k < 2 ? m.red : m.cream;
      let cursor = -width / 2;
      for (const [offset, w, kind] of bays[i]) {
        const u = width * offset, left = u - w / 2, right = u + w / 2;
        const door = kind === 'stair' && k === 0, small = kind === 'slot', bay = kind === 'bay';
        const lo = y + (door ? 0 : small ? 1.718 : kind === 'landing' ? 1.22 : .856);
        const hi = y + (small ? 2.126 : bay ? 2.535 : door ? 2.369 : 2.313);
        pane(finish, f, cursor, left, y, y + pitch);
        if (!door) pane(finish, f, left, right, y, lo);
        pane(finish, f, left, right, hi, y + pitch);
        const seed = (k * 19 + i * 13 + (offset > 0 ? 7 : 0)) % 23;
        windowLight(m, f, u, w, lo, hi, seed, bay, door, small);
        if (door) entrance(m, f, u);
        if (!small && kind !== 'stair' && (seed % 4 === 0 || (i === 7 && k === 4))) {
          condenser(m, f, bay ? u + w / 2 + .498 : u + .165, y + .438);
        }
        cursor = right;
      }
      pane(finish, f, cursor, width / 2, y, y + pitch);
    }
    if ([0, 3, 5, 6, 7, 8].includes(i)) {
      const x = (i === 3 || i === 5 ? -1 : 1) * (width / 2 - .391);
      m.stone.strut(f(x, .026, .1), f(x, eave, .1), .106, 6);
      for (let k = 0; k < 6; k++) pane(m.sash, f, x - .071, x + .071, base + k * pitch + .6, base + k * pitch + .646, .159);
    }
  }
}

function entrance(m: Paint, f: Face, u: number) {
  for (let i = 0; i < 4; i++) {
    const y = base - i * .163;
    box(m.stone, f, u, (y + bottom) / 2, .534 + i * .31, 2.115, y - bottom, 1.029 - i * .174);
  }
  box(m.sash, f, u, 2.902, .74, 2.678, .139, 1.56);
  box(m.red, f, u, 2.937, 1.48, 2.711, .131, .121);
  box(m.light, f, u, 2.814, .8, .604, .046, .159);
  for (const s of pair) {
    const x = u + s * .982;
    m.dark.strut(f(x, 2.831, 1.37), f(x, 2.047, .083), .06);
    m.sash.strut(f(x, base + .825, .42), f(x, .705, 1.743), .049);
    for (const v of [.52, 1.59]) m.sash.strut(f(x, .01, v), f(x, 1.331 - .351 * v, v), .048);
  }
}

// Three hip ridges rise from the wing tips to a common central junction.
// Each re-entrant corner is the end of a valley. Keep all nine eave runs.
function roof(m: Paint, ring: Plan) {
  const rim = scaled(ring, 1.055);
  const at = (p: Point, y: number): Vec3 => [p[0], y, p[1]];
  const high = at([-.064, .163], eave + 2.087);
  for (let i = 0; i < 9; i++) {
    const a = rim[i], b = rim[(i + 1) % 9];
    const f = front(a, b);
    box(m.sash, f, 0, eave - .039, -.061, length(a, b) + .061, .182, .167);
  }
  for (const i of [1, 4, 7]) {
    const [a, b, c, d] = [0, 1, 2, 3].map(j => at(rim[(i + j) % 9], eave + .034));
    const p = rim[i + 1], q = rim[(i + 2) % 9];
    const ridge = at(between([0, 0], between(p, q, .5), .742), eave + 1.963);
    m.tile.quad(a, high, ridge, b);
    m.tile.triangle(b, ridge, c);
    m.tile.quad(c, ridge, high, d);
    // Round ridge and hip caps are laid in short, overlapping pieces.
    for (let j = 0; j < 8; j++) {
      const t = j / 8, end = (j + 1.06) / 8;
      const cap = (v: number): Vec3 => [high[0] + (ridge[0] - high[0]) * v,
        high[1] + (ridge[1] - high[1]) * v, high[2] + (ridge[2] - high[2]) * v];
      m.red.strut(cap(t), cap(end), .17 + .015 * (j % 2), 6);
    }
    m.red.strut(b, ridge, .119);
    m.red.strut(c, ridge, .119);
    m.stone.strut(a, high, .094);
    const f = front(p, q);
    const h = eave + .82;
    box(m.sash, f, 0, h - .31, -.901, 2.038, .657, 1.16);
    pane(m.dark, f, -.825, .825, h - .497, h - .089, -.304);
    for (const x of [-.41, 0, .41]) m.sash.strut(f(x, h - .51, -.288), f(x, h, -.288), .058);
    m.cream.triangle(f(-1.057, h, -.323), f(1.057, h, -.323), f(0, h + .369, -.323));
    for (const side of pair) {
      const a = f(0, h + .414, -.214), b = f(1.163 * side, h - .007, -.214);
      m.sash.strut(a, b, .088);
      const c = f(1.163 * side, h - .007, -1.914), d = f(0, h + .414, -1.914);
      if (side < 0) m.tile.quad(a, d, c, b);
      else m.tile.quad(b, c, d, a);
    }
  }
}

export const bankAD09: ShanghaiSite = {
  key: 'bankAD09',
  ways: [way],
  build(lots, material) {
    const site = block('Jiyang Road Lane 95 No 8', [-2073, 9741], lots, material);
    const ring = site.outline(way);
    const m = finishes(site);
    site.g.extrude({ points: ring }, bottom, base - bottom, m.stone.material);
    site.g.extrude({ points: scaled(ring, 1.054) }, eave - .115, .127, m.cream.material);
    walls(m, ring);
    roof(m, ring);
    for (const batch of Object.values(m)) batch.flush();
    return site.group();
  },
};
